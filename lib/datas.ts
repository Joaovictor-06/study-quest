// Datas de estudo. Uma sessão pertence a um DIA ("2026-12-10"), e não a um
// instante. O dia é sempre calculado no fuso do usuário.
//
// Aqui um dia é um texto no formato AAAA-MM-DD. Esse formato tem uma
// vantagem: comparar os textos com < e > já compara as datas.

/** Que dia é "hoje" para quem está nesse fuso (ex.: "America/Sao_Paulo"). */
export function hojeNoFuso(fuso: string, agora: Date = new Date()): string {
  // O formato "en-CA" já sai como AAAA-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: fuso,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

/** O texto é uma data real no formato AAAA-MM-DD? (rejeita 2026-02-31) */
export function dataIsoValida(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const data = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === iso;
}

/** Quantos dias existem de `inicio` até `fim` (negativo se fim for antes). */
export function diasEntre(inicio: string, fim: string): number {
  const umDia = 24 * 60 * 60 * 1000;
  return Math.round(
    (Date.parse(`${fim}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) / umDia,
  );
}

/** Converte "2026-12-10" para o Date que a coluna DATE do banco espera. */
export function paraDataDoBanco(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Converte o Date lido de uma coluna DATE de volta para "2026-12-10". */
export function deDataDoBanco(data: Date): string {
  return data.toISOString().slice(0, 10);
}
