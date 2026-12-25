/** Métodos de pago del resumen de ruta (cada indicador del dashboard abre uno). */
export type MetodoResumen = "todas" | "efectivo" | "sinpe" | "credito" | "externos" | "otras-rutas";

export const METODOS_RESUMEN: { key: MetodoResumen; titulo: string; etiqueta: string }[] = [
  { key: "todas", titulo: "Ventas de hoy", etiqueta: "ventas" },
  { key: "efectivo", titulo: "Cobrado en efectivo", etiqueta: "efectivo" },
  { key: "sinpe", titulo: "Cobrado SINPE / transferencia", etiqueta: "Sinpe" },
  { key: "credito", titulo: "Crédito hoy", etiqueta: "crédito" },
  { key: "externos", titulo: "Cobros externos", etiqueta: "no suma a la ruta" },
  { key: "otras-rutas", titulo: "Cobros de otra ruta", etiqueta: "no suma a esta ruta" },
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
  /** Categoría del cobro (contado del día, abono de cuenta anterior…). */
  categoria?: string;
  /** Quién registró el movimiento. */
  usuario?: string;
  /** Cobrado por alguien fuera del equipo del camión: no suma a la ruta. */
  externo?: boolean;
  otraRuta?: boolean;
  clienteId?: string | null;
  rutaNombre?: string;
}

export interface FilaResumen {
  clienteId?: string | null;
  rutaNombre?: string;
  id: string;
  tipo: "Venta" | "Abono";
  fecha: string;
  cliente: string;
  monto: number;
  etiqueta: string;
  categoria?: string;
  usuario?: string;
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
 * coinciden con los indicadores del dashboard). Los cobros externos solo
 * aparecen en su propia vista y nunca en las demás.
 */
export function filtrarResumen(filas: FilaCobro[], metodo: MetodoResumen): FilaResumen[] {
  const out: FilaResumen[] = [];
  for (const f of filas) {
    const extra = { categoria: f.categoria, usuario: f.usuario, clienteId: f.clienteId, rutaNombre: f.rutaNombre };
    if (metodo === "otras-rutas") {
      if (f.otraRuta) out.push({ id: f.id, tipo: f.tipo, fecha: f.fecha, cliente: f.cliente, monto: f.total, etiqueta: etiquetaVenta(f), ...extra });
      continue;
    }
    if (f.otraRuta) continue;
    if (metodo === "externos") {
      if (f.externo) out.push({ id: f.id, tipo: f.tipo, fecha: f.fecha, cliente: f.cliente, monto: f.total, etiqueta: infoMetodo(metodo).etiqueta, ...extra });
      continue;
    }
    if (f.externo) continue;
    if (metodo === "todas") {
      if (f.tipo !== "Venta") continue;
      out.push({ id: f.id, tipo: f.tipo, fecha: f.fecha, cliente: f.cliente, monto: f.total, etiqueta: etiquetaVenta(f), ...extra });
      continue;
    }
    const monto = metodo === "efectivo" ? f.partes.efectivo : metodo === "sinpe" ? f.partes.sinpe : f.partes.credito;
    if (monto <= 0) continue;
    out.push({ id: f.id, tipo: f.tipo, fecha: f.fecha, cliente: f.cliente, monto, etiqueta: infoMetodo(metodo).etiqueta, ...extra });
  }
  return out;
}
