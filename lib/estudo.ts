// Operações de estudo que falam com o banco. Só roda no SERVIDOR.
// Toda a matemática (XP, nível, conquistas) vem de funções puras testadas;
// aqui só buscamos os dados, chamamos essas funções e gravamos o resultado.

import prisma from "@/lib/prisma";
import { deDataDoBanco, hojeNoFuso, paraDataDoBanco } from "@/lib/datas";
import {
  duracaoFinalSegundos,
  LIMITE_SEGUNDOS_SESSAO,
  segundosDePausa,
  segundosEstudados,
} from "@/lib/cronometro-regras";
import {
  calcularEstatisticas,
  conquistasNovas,
  MINUTOS_MINIMOS_SESSAO,
  xpDeEstudo,
  type SessaoParaCalculo,
} from "@/lib/conquistas";
import { limparNome, normalizarNome } from "@/lib/texto";
import { nivelPorXp, progressoDeNivel, xpDaSessao } from "@/lib/xp";
import { validarEdicaoSessaoManual, type EntradaSessaoManual } from "@/lib/sessao-regras";

// Tanto o prisma normal quanto o cliente de dentro de uma transação servem.
type Db = Pick<
  typeof prisma,
  "sessao" | "conquista" | "usuarioConquista" | "disciplina"
>;

/** Sessões que contam: finalizadas, não excluídas e com pelo menos 5 min. */
async function sessoesValidas(db: Db, usuarioId: string): Promise<SessaoParaCalculo[]> {
  const linhas = await db.sessao.findMany({
    where: {
      usuarioId,
      status: "FINALIZADA",
      excluidoEm: null,
      duracaoSegundos: { gte: MINUTOS_MINIMOS_SESSAO * 60 },
    },
    select: { dataEstudo: true, duracaoSegundos: true },
  });
  return linhas.map((l) => ({
    dataEstudo: deDataDoBanco(l.dataEstudo),
    minutos: (l.duracaoSegundos ?? 0) / 60,
  }));
}

/** Soma do XP de todas as conquistas que o usuário já desbloqueou. */
async function xpDasConquistas(db: Db, usuarioId: string): Promise<number> {
  const linhas = await db.usuarioConquista.findMany({
    where: { usuarioId },
    select: { conquista: { select: { xp: true } } },
  });
  return linhas.reduce((soma, l) => soma + l.conquista.xp, 0);
}

export type ConquistaGanha = { nome: string; xp: number; icone: string };

export type ResultadoSessao = {
  xpDaSessao: number;
  xpDeConquistas: number;
  conquistasNovas: ConquistaGanha[];
  nivelAntes: number;
  nivelDepois: number;
  xpTotal: number;
};

/** XP, conquistas e nível resultantes de fechar uma sessão (usa o estado ANTES de gravá-la). */
async function calcularGanhos(
  tx: Db,
  usuarioId: string,
  dataEstudo: string,
  minutos: number,
): Promise<ResultadoSessao> {
  const antes = await sessoesValidas(tx, usuarioId);
  const minutosDoDiaAntes = antes
    .filter((s) => s.dataEstudo === dataEstudo)
    .reduce((soma, s) => soma + s.minutos, 0);
  const xpConquistasAntes = await xpDasConquistas(tx, usuarioId);
  const xpTotalAntes = xpDeEstudo(antes) + xpConquistasAntes;

  const depois: SessaoParaCalculo[] = [...antes, { dataEstudo, minutos }];
  const catalogo = await tx.conquista.findMany({ where: { ativo: true } });
  const jaTem = await tx.usuarioConquista.findMany({
    where: { usuarioId },
    select: { conquistaId: true },
  });
  const novas = conquistasNovas(
    catalogo,
    new Set(jaTem.map((j) => j.conquistaId)),
    calcularEstatisticas(depois),
  );
  if (novas.length > 0) {
    await tx.usuarioConquista.createMany({
      data: novas.map((c) => ({ usuarioId, conquistaId: c.id })),
      skipDuplicates: true,
    });
  }

  const xpConquistasNovas = novas.reduce((soma, c) => soma + c.xp, 0);
  const xpTotal = xpDeEstudo(depois) + xpConquistasAntes + xpConquistasNovas;
  return {
    xpDaSessao: xpDaSessao(minutosDoDiaAntes, minutos),
    xpDeConquistas: xpConquistasNovas,
    conquistasNovas: novas.map((c) => ({ nome: c.nome, xp: c.xp, icone: c.icone })),
    nivelAntes: nivelPorXp(xpTotalAntes),
    nivelDepois: nivelPorXp(xpTotal),
    xpTotal,
  };
}

async function acharOuCriarDisciplina(tx: Db, usuarioId: string, nomeDigitado: string) {
  const nome = limparNome(nomeDigitado);
  const nomeNormalizado = normalizarNome(nome);
  return tx.disciplina.upsert({
    where: { usuarioId_nomeNormalizado: { usuarioId, nomeNormalizado } },
    create: { usuarioId, nome, nomeNormalizado },
    update: { arquivadaEm: null },
  });
}

/**
 * Grava uma sessão manual e já calcula XP e conquistas, tudo numa transação:
 * ou grava tudo, ou não grava nada.
 */
export async function registrarSessaoManual(
  usuarioId: string,
  entrada: EntradaSessaoManual,
): Promise<ResultadoSessao> {
  return prisma.$transaction(
    async (tx) => {
      const disciplina = await acharOuCriarDisciplina(tx, usuarioId, entrada.disciplina);
      // Os ganhos são calculados ANTES de gravar, com o estado de antes.
      const ganhos = await calcularGanhos(tx, usuarioId, entrada.dataEstudo, entrada.minutos);
      const agora = new Date();
      await tx.sessao.create({
        data: {
          usuarioId,
          disciplinaId: disciplina.id,
          assunto: entrada.assunto.trim() || null,
          oQueAprendi: entrada.oQueAprendi.trim() || null,
          origem: "MANUAL",
          status: "FINALIZADA",
          dataEstudo: paraDataDoBanco(entrada.dataEstudo),
          inicioEm: agora,
          fimEm: agora,
          duracaoSegundos: entrada.minutos * 60,
        },
      });
      return ganhos;
    },
    { timeout: 15000 },
  );
}

export type ResultadoEdicao =
  | { erro: string }
  | {
      erro?: undefined;
      diferencaXp: number;
      xpDeConquistas: number;
      conquistasNovas: ConquistaGanha[];
      nivelAntes: number;
      nivelDepois: number;
    };

export async function editarSessaoManual(
  usuarioId: string,
  sessaoId: string,
  entrada: EntradaSessaoManual,
  hoje: string,
): Promise<ResultadoEdicao> {
  return prisma.$transaction(
    async (tx) => {
      // 1. Busca a sessão. O usuarioId no filtro impede editar a de outra pessoa.
      const guardada = await tx.sessao.findFirst({
        where: {
          id: sessaoId,
          usuarioId,
          origem: "MANUAL",
          status: "FINALIZADA",
          excluidoEm: null,
        },
      });
      if (!guardada) return { erro: "Sessão não encontrada ou não pode ser editada." };

      // 2. Valida só o que mudou.
      const erro = validarEdicaoSessaoManual(
        { dataEstudo: deDataDoBanco(guardada.dataEstudo) },
        entrada,
        hoje,
      );
      if (erro) return { erro };

      // 3. Situação ANTES da edição.
      const antes = await sessoesValidas(tx, usuarioId);
      const xpConquistasAntes = await xpDasConquistas(tx, usuarioId);
      const xpTotalAntes = xpDeEstudo(antes) + xpConquistasAntes;

      // 4. Grava a edição.
      const disciplina = await acharOuCriarDisciplina(tx, usuarioId, entrada.disciplina);
      await tx.sessao.update({
        where: { id: sessaoId },
        data: {
          disciplinaId: disciplina.id,
          assunto: entrada.assunto.trim() || null,
          oQueAprendi: entrada.oQueAprendi.trim() || null,
          dataEstudo: paraDataDoBanco(entrada.dataEstudo),
          duracaoSegundos: entrada.minutos * 60,
        },
      });

      // 5. Lê de novo e vê se alguma conquista nova foi merecida.
      const depois = await sessoesValidas(tx, usuarioId);
      const catalogo = await tx.conquista.findMany({ where: { ativo: true } });
      const jaTem = await tx.usuarioConquista.findMany({
        where: { usuarioId },
        select: { conquistaId: true },
      });
      const novas = conquistasNovas(
        catalogo,
        new Set(jaTem.map((j) => j.conquistaId)),
        calcularEstatisticas(depois),
      );
      if (novas.length > 0) {
        await tx.usuarioConquista.createMany({
          data: novas.map((c) => ({ usuarioId, conquistaId: c.id })),
          skipDuplicates: true,
        });
      }

      const xpConquistasNovas = novas.reduce((soma, c) => soma + c.xp, 0);
      const xpTotalDepois = xpDeEstudo(depois) + xpConquistasAntes + xpConquistasNovas;

      return {
        diferencaXp: xpDeEstudo(depois) - xpDeEstudo(antes),
        xpDeConquistas: xpConquistasNovas,
        conquistasNovas: novas.map((c) => ({ nome: c.nome, xp: c.xp, icone: c.icone })),
        nivelAntes: nivelPorXp(xpTotalAntes),
        nivelDepois: nivelPorXp(xpTotalDepois),
      };
    },
    { timeout: 15000 },
  );
}

// ---------- Cronômetro ----------

const EM_ANDAMENTO = ["EM_ANDAMENTO", "PAUSADA"] as const;

export type SessaoAtiva = {
  id: string;
  status: "EM_ANDAMENTO" | "PAUSADA";
  disciplina: string;
  assunto: string | null;
  inicioEm: string; // ISO
  pausadoEm: string | null; // ISO
  tempoPausadoSegundos: number;
};

/** A sessão de cronômetro aberta do usuário (só pode existir uma). */
export async function buscarSessaoAtiva(usuarioId: string): Promise<SessaoAtiva | null> {
  const s = await prisma.sessao.findFirst({
    where: { usuarioId, excluidoEm: null, status: { in: [...EM_ANDAMENTO] } },
    select: {
      id: true,
      status: true,
      assunto: true,
      inicioEm: true,
      pausadoEm: true,
      tempoPausadoSegundos: true,
      disciplina: { select: { nome: true } },
    },
  });
  if (!s || !s.inicioEm) return null;
  return {
    id: s.id,
    status: s.status as SessaoAtiva["status"],
    disciplina: s.disciplina.nome,
    assunto: s.assunto,
    inicioEm: s.inicioEm.toISOString(),
    pausadoEm: s.pausadoEm?.toISOString() ?? null,
    tempoPausadoSegundos: s.tempoPausadoSegundos,
  };
}

export async function iniciarCronometro(
  usuarioId: string,
  fuso: string,
  disciplinaDigitada: string,
  assunto: string,
): Promise<string | null> {
  return prisma.$transaction(async (tx) => {
    const aberta = await tx.sessao.findFirst({
      where: { usuarioId, excluidoEm: null, status: { in: [...EM_ANDAMENTO] } },
      select: { id: true },
    });
    if (aberta) return "Você já tem uma sessão em andamento.";

    const disciplina = await acharOuCriarDisciplina(tx, usuarioId, disciplinaDigitada);
    const agora = new Date();
    await tx.sessao.create({
      data: {
        usuarioId,
        disciplinaId: disciplina.id,
        assunto: assunto.trim() || null,
        origem: "CRONOMETRO",
        status: "EM_ANDAMENTO",
        // O dia é o do INÍCIO, no fuso do usuário.
        dataEstudo: paraDataDoBanco(hojeNoFuso(fuso, agora)),
        inicioEm: agora,
      },
    });
    return null;
  });
}

export async function pausarCronometro(usuarioId: string): Promise<string | null> {
  const r = await prisma.sessao.updateMany({
    where: { usuarioId, excluidoEm: null, status: "EM_ANDAMENTO" },
    data: { status: "PAUSADA", pausadoEm: new Date() },
  });
  return r.count === 0 ? "Nenhuma sessão em andamento para pausar." : null;
}

export async function retomarCronometro(usuarioId: string): Promise<string | null> {
  return prisma.$transaction(async (tx) => {
    const s = await tx.sessao.findFirst({
      where: { usuarioId, excluidoEm: null, status: "PAUSADA" },
    });
    if (!s || !s.pausadoEm) return "Nenhuma sessão pausada para retomar.";
    await tx.sessao.update({
      where: { id: s.id },
      data: {
        status: "EM_ANDAMENTO",
        pausadoEm: null,
        tempoPausadoSegundos:
          s.tempoPausadoSegundos + segundosDePausa(s.pausadoEm, new Date()),
      },
    });
    return null;
  });
}

export type ResultadoFinalizar =
  | { tipo: "ok"; ganhos: ResultadoSessao; minutos: number; cortada: boolean }
  | { tipo: "curta" }
  | { tipo: "erro"; mensagem: string };

export async function finalizarCronometro(
  usuarioId: string,
  oQueAprendi: string,
): Promise<ResultadoFinalizar> {
  return prisma.$transaction(
    async (tx) => {
      const s = await tx.sessao.findFirst({
        where: { usuarioId, excluidoEm: null, status: { in: [...EM_ANDAMENTO] } },
      });
      if (!s || !s.inicioEm) {
        return { tipo: "erro", mensagem: "Nenhuma sessão em andamento." } as const;
      }

      const agora = new Date();
      const tempos = {
        inicioEm: s.inicioEm,
        pausadoEm: s.pausadoEm,
        tempoPausadoSegundos: s.tempoPausadoSegundos,
      };
      const duracao = duracaoFinalSegundos(tempos, agora);
      const cortada = segundosEstudados(tempos, agora) > LIMITE_SEGUNDOS_SESSAO;

      // Menos de 5 min não é sessão válida: descarta (exclusão lógica).
      if (duracao < MINUTOS_MINIMOS_SESSAO * 60) {
        await tx.sessao.update({
          where: { id: s.id },
          data: { status: "FINALIZADA", fimEm: agora, duracaoSegundos: duracao, excluidoEm: agora },
        });
        return { tipo: "curta" } as const;
      }

      const minutos = duracao / 60;
      const ganhos = await calcularGanhos(tx, usuarioId, deDataDoBanco(s.dataEstudo), minutos);
      await tx.sessao.update({
        where: { id: s.id },
        data: {
          status: "FINALIZADA",
          fimEm: agora,
          pausadoEm: null,
          duracaoSegundos: duracao,
          oQueAprendi: oQueAprendi.trim() || null,
        },
      });
      return { tipo: "ok", ganhos, minutos: Math.round(minutos), cortada } as const;
    },
    { timeout: 15000 },
  );
}

/** Tudo que o dashboard mostra, calculado a partir do banco. */
export async function carregarResumo(usuarioId: string, hoje: string) {
  const [ativa, sessoes, xpConquistas, totalConquistas, conquistadas, historico, disciplinas] =
    await Promise.all([
      buscarSessaoAtiva(usuarioId),
      sessoesValidas(prisma, usuarioId),
      xpDasConquistas(prisma, usuarioId),
      prisma.conquista.count({ where: { ativo: true } }),
      prisma.usuarioConquista.count({ where: { usuarioId } }),
      prisma.sessao.findMany({
        where: { usuarioId, status: "FINALIZADA", excluidoEm: null },
        orderBy: [{ dataEstudo: "desc" }, { criadoEm: "desc" }],
        take: 10,
        select: {
          id: true,
          origem: true,
          oQueAprendi: true,
          assunto: true,
          dataEstudo: true,
          duracaoSegundos: true,
          disciplina: { select: { nome: true } },
        },
      }),
      prisma.disciplina.findMany({
        where: { usuarioId, arquivadaEm: null },
        orderBy: { nome: "asc" },
        select: { nome: true },
      }),
    ]);

  const est = calcularEstatisticas(sessoes);
  const xpTotal = xpDeEstudo(sessoes) + xpConquistas;
  const minutosHoje = sessoes
    .filter((s) => s.dataEstudo === hoje)
    .reduce((soma, s) => soma + s.minutos, 0);

  return {
    ativa,
    progresso: progressoDeNivel(xpTotal),
    minutosTotais: est.minutosAcumulados,
    diasEstudados: est.diasEstudados.length,
    conquistadas,
    totalConquistas,
    minutosHoje,
    disciplinas: disciplinas.map((d) => d.nome),
    historico: historico.map((h) => ({
      id: h.id,
      origem: h.origem,
      oQueAprendi: h.oQueAprendi,
      disciplina: h.disciplina.nome,
      assunto: h.assunto,
      dataEstudo: deDataDoBanco(h.dataEstudo),
      minutos: Math.round((h.duracaoSegundos ?? 0) / 60),
    })),
  };
}
