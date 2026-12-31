"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { hojeNoFuso } from "@/lib/datas";
import {
  editarSessaoManual,
  finalizarCronometro,
  iniciarCronometro,
  pausarCronometro,
  registrarSessaoManual,
  retomarCronometro,
  type ResultadoFinalizar,
  type ResultadoSessao,
  type ResultadoEdicao,
} from "@/lib/estudo";
import { REGRAS_SESSAO, validarSessaoManual } from "@/lib/sessao-regras";

export type EstadoFormulario = {
  erro?: string;
  resultado?: ResultadoSessao;
  // muda a cada sucesso, para o formulário saber que deve limpar
  chave?: number;
};

export async function registrarSessaoAction(
  _anterior: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  // O usuário vem SEMPRE da sessão de login, nunca do formulário.
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { erro: "Sua sessão expirou. Entre novamente." };

  const fuso = session.user.fusoHorario || "America/Sao_Paulo";
  const hoje = hojeNoFuso(fuso);

  const entrada = {
    disciplina: String(formData.get("disciplina") ?? ""),
    assunto: String(formData.get("assunto") ?? ""),
    oQueAprendi: String(formData.get("oQueAprendi") ?? ""),
    minutos: Number(formData.get("minutos")),
    dataEstudo: String(formData.get("dataEstudo") ?? ""),
  };

  const erro = validarSessaoManual(entrada, hoje);
  if (erro) return { erro };

  try {
    const resultado = await registrarSessaoManual(session.user.id, entrada);
    revalidatePath("/dashboard");
    return { resultado, chave: Date.now() };
  } catch (e) {
    console.error("Erro ao registrar sessão:", e);
    return { erro: "Não foi possível salvar agora. Tente novamente." };
  }
}

// ---------- Cronômetro ----------

export type EstadoCronometro = {
  erro?: string;
  finalizacao?: ResultadoFinalizar;
};

export async function cronometroAction(
  _anterior: EstadoCronometro,
  formData: FormData,
): Promise<EstadoCronometro> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { erro: "Sua sessão expirou. Entre novamente." };
  const usuarioId = session.user.id;
  const fuso = session.user.fusoHorario || "America/Sao_Paulo";
  const acao = String(formData.get("acao") ?? "");

  try {
    let erro: string | null = null;
    let finalizacao: ResultadoFinalizar | undefined;

    if (acao === "iniciar") {
      const disciplina = String(formData.get("disciplina") ?? "").trim();
      const assunto = String(formData.get("assunto") ?? "");
      if (!disciplina) return { erro: "Informe a disciplina." };
      if (disciplina.length > REGRAS_SESSAO.tamanhoMaximoDisciplina)
        return { erro: "Nome da disciplina muito longo." };
      if (assunto.length > REGRAS_SESSAO.tamanhoMaximoAssunto)
        return { erro: "Assunto muito longo." };
      erro = await iniciarCronometro(usuarioId, fuso, disciplina, assunto);
    } else if (acao === "pausar") {
      erro = await pausarCronometro(usuarioId);
    } else if (acao === "retomar") {
      erro = await retomarCronometro(usuarioId);
    } else if (acao === "finalizar") {
      const aprendi = String(formData.get("oQueAprendi") ?? "");
      if (aprendi.length > REGRAS_SESSAO.tamanhoMaximoAprendizado)
        return { erro: "O texto de \"o que aprendi\" está muito longo." };
      finalizacao = await finalizarCronometro(usuarioId, aprendi);
    } else {
      return { erro: "Ação inválida." };
    }

    revalidatePath("/dashboard");
    if (erro) return { erro };
    return { finalizacao };
  } catch (e) {
    console.error("Erro no cronômetro:", e);
    return { erro: "Não foi possível concluir agora. Tente novamente." };
  }
}

export type EstadoEdicao = {
  erro?: string;
  resultado?: ResultadoEdicao;
};

export async function editarSessaoAction(
  _anterior: EstadoEdicao,
  formData: FormData,
): Promise<EstadoEdicao> {
  const session = await auth.api.getSession({ headers: await headers()});
  if (!session) return { erro: "Sua sessao expirou. Entre novamente."};

  const sessaoId = String(formData.get("sessaoId") ?? "");
  if (!sessaoId) return { erro: "Sessao nao informada."};

  const entrada = {
    disciplina: String(formData.get("disciplina") ?? ""),
    assunto: String(formData.get("assunto") ?? ""),
    oQueAprendi: String(formData.get("oQueAprendi") ?? ""),
    minutos: Number(formData.get("minutos")),
    dataEstudo: String(formData.get("dataEstudo") ?? ""),
    };

  const hoje = hojeNoFuso(session.user.fusoHorario || "America/Sao_Paulo");
  
  try {
    const resultado = await editarSessaoManual(session.user.id, sessaoId, entrada, hoje);
    if (resultado.erro) return { erro: resultado.erro };

    revalidatePath("/dashboard");
    return { resultado };
  }catch (e) {
    console.error("Erroi ao editar sessao:", e);
    return { erro: "Nao foi possivel salvar agora. Tente novamente."};
  }
}
