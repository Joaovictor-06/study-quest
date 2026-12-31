// Regras de XP e níveis do Study Quest.
//
// São funções PURAS: recebem números e devolvem números, sem consultar
// o banco. Por isso dá para testá-las isoladamente e usá-las no servidor
// (que decide o XP de verdade) e na tela (que só mostra).
//
// Todos os valores de balanceamento ficam aqui em cima: ajustar o jogo
// é mudar números, não lógica.

// ---------- Configuração ----------

/** Faixas de XP por dia: até X minutos acumulados no dia, rende Y XP/min. */
const FAIXAS_DIARIAS = [
  { ateMinutos: 180, xpPorMinuto: 1 }, // até 3 h: 100%
  { ateMinutos: 300, xpPorMinuto: 0.5 }, // de 3 h a 5 h: 50%
  { ateMinutos: Infinity, xpPorMinuto: 0.25 }, // acima de 5 h: 25%
] as const;

/** Teto de minutos contabilizados por dia (12 h). O que passar não rende XP. */
export const TETO_MINUTOS_POR_DIA = 720;

/** Nível n começa em 50 * n * (n - 1) XP: 0, 100, 300, 600, 1000... */
const BASE_NIVEL = 50;

const TITULOS = [
  { aPartirDoNivel: 10, titulo: "Mestre" },
  { aPartirDoNivel: 7, titulo: "Veterano" },
  { aPartirDoNivel: 5, titulo: "Dedicado" },
  { aPartirDoNivel: 3, titulo: "Aprendiz" },
  { aPartirDoNivel: 1, titulo: "Novato" },
] as const;

// ---------- XP ----------

/**
 * XP total de um dia, a partir do total de minutos estudados nele.
 * Arredonda UMA vez, no total do dia, para os erros não se acumularem.
 */
export function xpDoDia(minutosNoDia: number): number {
  const minutos = Math.min(Math.max(minutosNoDia, 0), TETO_MINUTOS_POR_DIA);

  let xp = 0;
  let inicioDaFaixa = 0;
  for (const faixa of FAIXAS_DIARIAS) {
    if (minutos <= inicioDaFaixa) break;
    const fimDaFaixa = Math.min(minutos, faixa.ateMinutos);
    xp += (fimDaFaixa - inicioDaFaixa) * faixa.xpPorMinuto;
    inicioDaFaixa = faixa.ateMinutos;
  }
  return Math.round(xp);
}

/**
 * XP que UMA sessão acrescentou: o XP do dia depois dela menos o XP do dia
 * antes dela. Isso resolve a sessão que cruza a fronteira de uma faixa.
 */
export function xpDaSessao(minutosAntes: number, minutosDaSessao: number): number {
  return xpDoDia(minutosAntes + minutosDaSessao) - xpDoDia(minutosAntes);
}

// ---------- Níveis ----------

/** XP total necessário para ALCANÇAR o nível n. */
export function xpParaNivel(nivel: number): number {
  return BASE_NIVEL * nivel * (nivel - 1);
}

/** Nível correspondente a um XP total (o nível mínimo é 1). */
export function nivelPorXp(xp: number): number {
  const xpSeguro = Math.max(xp, 0);
  // Resolve 50·n·(n−1) ≤ xp para n e corrige eventuais erros de arredondamento.
  let nivel = Math.floor((1 + Math.sqrt(1 + (4 * xpSeguro) / BASE_NIVEL)) / 2);
  while (xpParaNivel(nivel + 1) <= xpSeguro) nivel++;
  while (nivel > 1 && xpParaNivel(nivel) > xpSeguro) nivel--;
  return Math.max(nivel, 1);
}

export function tituloDoNivel(nivel: number): string {
  return (
    TITULOS.find((t) => nivel >= t.aPartirDoNivel)?.titulo ??
    TITULOS[TITULOS.length - 1].titulo
  );
}

export type ProgressoDeNivel = {
  nivel: number;
  titulo: string;
  xpTotal: number;
  /** XP ganho dentro do nível atual. */
  xpNoNivel: number;
  /** XP que o nível atual exige para chegar ao próximo. */
  xpDoNivel: number;
  /** XP que falta para o próximo nível. */
  xpFaltando: number;
  /** De 0 a 1, para a barra de progresso. */
  fracao: number;
};

/** Tudo que a barra de progresso do dashboard precisa, a partir do XP total. */
export function progressoDeNivel(xpTotal: number): ProgressoDeNivel {
  const xp = Math.max(xpTotal, 0);
  const nivel = nivelPorXp(xp);
  const inicio = xpParaNivel(nivel);
  const proximo = xpParaNivel(nivel + 1);
  return {
    nivel,
    titulo: tituloDoNivel(nivel),
    xpTotal: xp,
    xpNoNivel: xp - inicio,
    xpDoNivel: proximo - inicio,
    xpFaltando: proximo - xp,
    fracao: (xp - inicio) / (proximo - inicio),
  };
}

/**
 * Quanto o XP muda quando uma sessão passa de `minutosAntigos` para
 * `minutosNovos`. `minutosDasOutras` são os minutos do mesmo dia SEM
 * contar a sessão editada.
 */
export function xpDaEdicao(
  minutosDasOutras: number,
  minutosAntigos: number,
  minutosNovos: number,
): number {
  const xpAntes = xpDoDia(minutosDasOutras + minutosAntigos);
  const xpDepois = xpDoDia(minutosDasOutras + minutosNovos);
  return xpDepois - xpAntes;
}
