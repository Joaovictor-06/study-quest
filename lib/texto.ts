// Pequenas funções de texto usadas em várias telas e regras.

/**
 * Forma "comparável" de um nome: sem acento, sem espaços repetidos e em
 * minúsculas. "Matemática", "matematica" e " MATEMÁTICA " viram a mesma coisa.
 */
export function normalizarNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Remove espaços sobrando e junta espaços repetidos, mantendo as letras. */
export function limparNome(nome: string): string {
  return nome.replace(/\s+/g, " ").trim();
}

/** 90 -> "1 h 30 min"; 45 -> "45 min"; 120 -> "2 h". */
export function formatarMinutos(total: number): string {
  const minutos = Math.round(total);
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (horas === 0) return `${resto} min`;
  if (resto === 0) return `${horas} h`;
  return `${horas} h ${resto} min`;
}

/** "2026-12-10" -> "10/12/2026". */
export function formatarDataBr(iso: string): string {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}
