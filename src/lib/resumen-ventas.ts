/** Métodos de pago del resumen de ruta (cada indicador del dashboard abre uno). */
export type MetodoResumen = "todas" | "efectivo" | "sinpe" | "credito";

export const METODOS_RESUMEN: { key: MetodoResumen; titulo: string; etiqueta: string }[] = [
  { key: "todas", titulo: "Ventas de hoy", etiqueta: "ventas" },
  { key: "efectivo", titulo: "Cobrado en efectivo", etiqueta: "efectivo" },
  { key: "sinpe", titulo: "Cobrado SINPE / transferencia", etiqueta: "Sinpe" },
  { key: "credito", titulo: "Crédito hoy", etiqueta: "crédito" },
];

export function esMetodoResumen(valor: unknown): valor is MetodoResumen {
  return METODOS_RESUMEN.some((m) => m.key === valor);
}

export function infoMetodo(key: MetodoResumen) {
  return METODOS_RESUMEN.find((m) => m.key === key) ?? METODOS_RESUMEN[0];
}

/** Una venta o un abono del día, con cuánto se cobró por cada forma de pago. */
export interface FilaCobro {
  id: string;
  tipo: "Venta" | "Abono";
  fecha: string;
  cliente: string;
  total: number;
  partes: { efectivo: number; sinpe: number; credito: number };
}

export interface FilaResumen {
  id: string;
  tipo: "Venta" | "Abono";
  fecha: string;
  cliente: string;
  monto: number;
  etiqueta: string;
}

function etiquetaVenta(f: FilaCobro): string {
  if (f.partes.credito > 0) return "crédito";
  if (f.partes.efectivo > 0 && f.partes.sinpe > 0) return "efectivo + Sinpe";
  if (f.partes.sinpe > 0) return "Sinpe";
  return "efectivo";
}

/**
 * "todas" muestra solo ventas por su total. Los demás métodos muestran
 * ventas y abonos, con el monto cobrado por ese método (así los totales
 * coinciden con los indicadores del dashboard).
 */
export function filtrarResumen(filas: FilaCobro[], metodo: MetodoResumen): FilaResumen[] {
  const out: FilaResumen[] = [];
  for (const f of filas) {
    if (metodo === "todas") {
      if (f.tipo !== "Venta") continue;
      out.push({ id: f.id, tipo: f.tipo, fecha: f.fecha, cliente: f.cliente, monto: f.total, etiqueta: etiquetaVenta(f) });
      continue;
    }
    const monto = metodo === "efectivo" ? f.partes.efectivo : metodo === "sinpe" ? f.partes.sinpe : f.partes.credito;
    if (monto <= 0) continue;
    out.push({ id: f.id, tipo: f.tipo, fecha: f.fecha, cliente: f.cliente, monto, etiqueta: infoMetodo(metodo).etiqueta });
  }
  return out;
}
