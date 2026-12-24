/** Nombre del cliente genérico de ventas de contado (uno por ruta). Nunca maneja crédito. */
export const CLIENTE_CONTADO = "Cliente contado";

export function esClienteContado(nombre: string | null | undefined): boolean {
  return (nombre ?? "").trim() === CLIENTE_CONTADO;
}
