// Regras de validação do registro manual de sessão.
// Esta validação roda no SERVIDOR. A tela também confere os campos, mas
// isso é só conforto: quem decide é sempre o servidor.

import { EmailOTPOptions } from "better-auth/plugins";
import { dataIsoValida, diasEntre } from "./datas";

export const REGRAS_SESSAO = {
  minutosMinimos: 5, // abaixo disso não é uma sessão válida
  minutosMaximos: 240, // 4 horas por sessão
  diasParaTras: 7, // até quantos dias atrás se pode registrar
  tamanhoMaximoDisciplina: 60,
  tamanhoMaximoAssunto: 120,
  tamanhoMaximoAprendizado: 1000,
} as const;

export type EntradaSessaoManual = {
  disciplina: string;
  assunto: string;
  oQueAprendi: string;
  minutos: number;
  dataEstudo: string; // AAAA-MM-DD
};

/** Devolve a mensagem de erro, ou null se estiver tudo certo. */
export function validarSessaoManual(
  entrada: EntradaSessaoManual,
  hoje: string,
): string | null {
  const disciplina = entrada.disciplina.trim();
  if (!disciplina) return "Informe a disciplina.";
  if (disciplina.length > REGRAS_SESSAO.tamanhoMaximoDisciplina) {
    return `O nome da disciplina pode ter até ${REGRAS_SESSAO.tamanhoMaximoDisciplina} caracteres.`;
  }

  if (!Number.isInteger(entrada.minutos)) {
    return "Informe a duração em minutos, como um número inteiro.";
  }
  if (entrada.minutos < REGRAS_SESSAO.minutosMinimos) {
    return `A sessão precisa ter pelo menos ${REGRAS_SESSAO.minutosMinimos} minutos.`;
  }
  if (entrada.minutos > REGRAS_SESSAO.minutosMaximos) {
    return "Cada sessão pode ter no máximo 4 horas. Divida em sessões menores.";
  }

  if (!dataIsoValida(entrada.dataEstudo)) return "Data inválida.";
  if (entrada.dataEstudo > hoje) {
    return "Não é possível registrar estudo no futuro.";
  }
  if (diasEntre(entrada.dataEstudo, hoje) > REGRAS_SESSAO.diasParaTras) {
    return `Só é possível registrar sessões dos últimos ${REGRAS_SESSAO.diasParaTras} dias.`;
  }

  if (entrada.assunto.length > REGRAS_SESSAO.tamanhoMaximoAssunto) {
    return `O assunto pode ter até ${REGRAS_SESSAO.tamanhoMaximoAssunto} caracteres.`;
  }
  if (entrada.oQueAprendi.length > REGRAS_SESSAO.tamanhoMaximoAprendizado) {
    return `O campo "o que aprendi" pode ter até ${REGRAS_SESSAO.tamanhoMaximoAprendizado} caracteres.`;
  }
  return null;
}

export type sessaoGuardada = {dataEstudo: string};

/**
 * *Valida a edicao de uma seçao manual. a regra da data (futuro e limite de
 * 7 dias) so vale se a pessoa mudou a data. se a daa e a mesma, ela ja foi
 * aceita quando a sessao foi criada.
 */
export function validarEdicaoSessaoManual(
  guardada: sessaoGuardada,
  nova: EntradaSessaoManual,
  hoje: string,
): string | null {
  const dataMudou = nova.dataEstudo !== guardada.dataEstudo

  // Se a daa nao mudou, trocamos por Hoje so para a validaçao ignorar
  // a regra da data, ja que hoje sempre passa nela.
  return validarSessaoManual(
    {...nova, dataEstudo: dataMudou ? nova.dataEstudo : hoje},
    hoje,
  );
}