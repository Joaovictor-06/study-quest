// Regras das conquistas e do XP de estudo, sem acesso ao banco (funções puras).
//
// O servidor busca as sessões válidas do usuário, passa para cá, e estas
// funções respondem: quantos dias ele estudou, quais conquistas merece etc.

import { diasEntre } from "./datas";
import { TETO_MINUTOS_POR_DIA, xpDoDia } from "./xp";

/** Sessão com menos minutos que isso não conta (não é "válida"). */
export const MINUTOS_MINIMOS_SESSAO = 5;
/** Para o dia contar como "dia de estudo", a soma do dia precisa de pelo menos isto. */
export const MINUTOS_MINIMOS_DIA_DE_ESTUDO = 10;

export type TipoCriterio =
  | "SESSOES_VALIDAS"
  | "MINUTOS_EM_UM_DIA"
  | "TEMPO_ACUMULADO"
  | "DIAS_ESTUDADOS"
  | "RETORNO_ESTUDO";

/** Uma sessão válida: o dia (AAAA-MM-DD) e quantos minutos ela teve. */
export type SessaoParaCalculo = { dataEstudo: string; minutos: number };

export type Estatisticas = {
  sessoesValidas: number;
  /** Minutos acumulados, com o teto diário já aplicado. */
  minutosAcumulados: number;
  /** Maior total de minutos em um único dia (com o teto aplicado). */
  maxMinutosEmUmDia: number;
  /** Dias de estudo (>= 10 min no dia), em ordem crescente. */
  diasEstudados: string[];
};

/** Soma os minutos de cada dia (sem teto). */
export function minutosPorDia(sessoes: SessaoParaCalculo[]): Map<string, number> {
  const mapa = new Map<string, number>();
  for (const s of sessoes) {
    mapa.set(s.dataEstudo, (mapa.get(s.dataEstudo) ?? 0) + s.minutos);
  }
  return mapa;
}

/** XP que o estudo rendeu, somando o XP de cada dia (faixas e teto diários). */
export function xpDeEstudo(sessoes: SessaoParaCalculo[]): number {
  let total = 0;
  for (const minutos of minutosPorDia(sessoes).values()) {
    total += xpDoDia(minutos);
  }
  return total;
}

export function calcularEstatisticas(sessoes: SessaoParaCalculo[]): Estatisticas {
  const porDia = minutosPorDia(sessoes);

  let minutosAcumulados = 0;
  let maxMinutosEmUmDia = 0;
  const diasEstudados: string[] = [];

  for (const [dia, minutos] of porDia) {
    const contados = Math.min(minutos, TETO_MINUTOS_POR_DIA);
    minutosAcumulados += contados;
    maxMinutosEmUmDia = Math.max(maxMinutosEmUmDia, contados);
    if (minutos >= MINUTOS_MINIMOS_DIA_DE_ESTUDO) diasEstudados.push(dia);
  }

  diasEstudados.sort(); // AAAA-MM-DD ordena certo como texto
  return {
    sessoesValidas: sessoes.length,
    minutosAcumulados,
    maxMinutosEmUmDia,
    diasEstudados,
  };
}

/**
 * Houve um "retorno"? Dois dias de estudo seguidos (na lista ordenada) com
 * pelo menos `diasParado` dias SEM estudar entre eles.
 * Ex.: estudou segunda e voltou sexta = 3 dias parado (ter, qua, qui).
 */
function houveRetorno(diasEstudados: string[], diasParado: number): boolean {
  for (let i = 1; i < diasEstudados.length; i++) {
    if (diasEntre(diasEstudados[i - 1], diasEstudados[i]) >= diasParado + 1) {
      return true;
    }
  }
  return false;
}

export type CriterioConquista = {
  id: string;
  tipoCriterio: TipoCriterio;
  valorCriterio: number;
};

/** O usuário, com estas estatísticas, cumpre o critério da conquista? */
export function conquistaAtingida(
  conquista: CriterioConquista,
  est: Estatisticas,
): boolean {
  const alvo = conquista.valorCriterio;
  switch (conquista.tipoCriterio) {
    case "SESSOES_VALIDAS":
      return est.sessoesValidas >= alvo;
    case "MINUTOS_EM_UM_DIA":
      return est.maxMinutosEmUmDia >= alvo;
    case "TEMPO_ACUMULADO":
      return est.minutosAcumulados >= alvo;
    case "DIAS_ESTUDADOS":
      return est.diasEstudados.length >= alvo;
    case "RETORNO_ESTUDO":
      return houveRetorno(est.diasEstudados, alvo);
  }
}

/** Do catálogo, quais conquistas o usuário passou a merecer e ainda não tinha? */
export function conquistasNovas<T extends CriterioConquista>(
  catalogo: T[],
  jaDesbloqueadas: Set<string>,
  est: Estatisticas,
): T[] {
  return catalogo.filter(
    (c) => !jaDesbloqueadas.has(c.id) && conquistaAtingida(c, est),
  );
}
