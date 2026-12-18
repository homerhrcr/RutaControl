/** Minúsculas, sin tildes ni diacríticos y sin espacios en los extremos. */
export function normalizarTexto(t: string | null | undefined): string {
  return (t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}
