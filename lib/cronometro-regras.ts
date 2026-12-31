// Regras do cronômetro (funções puras). O tempo SEMPRE é calculado no servidor
// a partir dos horários guardados; o relógio da tela é só visual.

export const LIMITE_SEGUNDOS_SESSAO = 4 * 60 * 60; // 4 h

export type TemposDaSessao = {
  inicioEm: Date;
  pausadoEm: Date | null; // preenchido enquanto estiver pausada
  tempoPausadoSegundos: number; // soma das pausas já encerradas
};

/** Segundos realmente estudados até `agora`, sem o limite de 4 h. */
export function segundosEstudados(t: TemposDaSessao, agora: Date): number {
  const fimDaContagem = t.pausadoEm ?? agora;
  const bruto = (fimDaContagem.getTime() - t.inicioEm.getTime()) / 1000;
  return Math.max(0, Math.floor(bruto - t.tempoPausadoSegundos));
}

/** Duração final: o cronômetro esquecido ligado é cortado em 4 h. */
export function duracaoFinalSegundos(t: TemposDaSessao, agora: Date): number {
  return Math.min(segundosEstudados(t, agora), LIMITE_SEGUNDOS_SESSAO);
}

/** Segundos de pausa a somar ao retomar. */
export function segundosDePausa(pausadoEm: Date, agora: Date): number {
  return Math.max(0, Math.floor((agora.getTime() - pausadoEm.getTime()) / 1000));
}
