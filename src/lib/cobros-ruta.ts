import { desglosarMedio } from "./pago-mixto";

/** Carga con su vendedor responsable y los acompañantes confirmados. */
export interface CargaConEquipo {
  vendedor_id: string | null;
  cargas_camion_equipo?: { user_id: string; nombre?: string | null }[] | null;
}

/** Usuarios que andan en el camión: el responsable más los acompañantes. */
export function equipoDeCarga(carga: CargaConEquipo): string[] {
  const ids = [carga.vendedor_id, ...(carga.cargas_camion_equipo ?? []).map((e) => e.user_id)];
  return Array.from(new Set(ids.filter(Boolean) as string[]));
}

export function esDelEquipo(carga: CargaConEquipo, usuarioId: string | null | undefined): boolean {
  return !!usuarioId && equipoDeCarga(carga).includes(usuarioId);
}

export type CategoriaCobro = "contado" | "credito" | "abono_dia" | "abono_anterior" | "externo" | "otra_ruta";

export const CATEGORIA_LABEL: Record<CategoriaCobro, string> = {
  contado: "Contado del día",
  credito: "Venta a crédito",
  abono_dia: "Abono a venta del día",
  abono_anterior: "Abono de cuenta anterior",
  externo: "Cobro externo · no suma a la ruta",
  otra_ruta: "Cobro de otra ruta · no suma a esta ruta",
};

export interface VentaRuta {
  id: string;
  fecha: string;
  total: number | string;
  cliente_id: string | null;
  metodo_pago: string;
  medio_pago: string | null;
  vendedor_id?: string | null;
}

export interface AbonoRuta {
  id: string;
  fecha: string;
  monto: number | string;
  cliente_id: string | null;
  medio_pago: string | null;
  cobrador_id: string | null;
  /** Venta que originó la deuda abonada (null en saldos históricos). */
  venta_id: string | null;
  ruta_id?: string | null;
}

export interface MovimientoRuta {
  id: string;
  tipo: "Venta" | "Abono";
  categoria: CategoriaCobro;
  fecha: string;
  cliente_id: string | null;
  usuario_id: string | null;
  total: number;
  efectivo: number;
  electronico: number;
  credito: number;
  ruta_id?: string | null;
}

interface Subtotal { efectivo: number; electronico: number; total: number }
const cero = (): Subtotal => ({ efectivo: 0, electronico: 0, total: 0 });

/**
 * Cuadre de dineros de una ruta. Solo suma lo cobrado por el equipo del camión:
 * los abonos de otros usuarios quedan aparte como «cobros externos» y nunca
 * entran al efectivo a entregar.
 */
export function calcularCobrosRuta(p: { ventas: VentaRuta[]; abonos: AbonoRuta[]; gastos: { monto: number | string }[]; equipo: string[]; rutaId?: string | null }) {
  const equipo = new Set(p.equipo);
  const ventasDelDia = new Set(p.ventas.map((v) => v.id));
  const contado = cero(), abonosDia = cero(), abonosAnteriores = cero();
  const externos = { total: 0, cantidad: 0, cobradores: [] as string[] };
  const otrasRutas = { ...cero(), cantidad: 0 };
  const movimientos: MovimientoRuta[] = [];
  const visitados = new Set<string>();
  let totalVentas = 0, credito = 0;

  for (const v of p.ventas) {
    const total = Number(v.total);
    totalVentas += total;
    if (v.cliente_id) visitados.add(v.cliente_id);
    const base = { id: v.id, tipo: "Venta" as const, fecha: v.fecha, cliente_id: v.cliente_id, usuario_id: v.vendedor_id ?? null, total };
    if (v.metodo_pago === "credito") {
      credito += total;
      movimientos.push({ ...base, categoria: "credito", efectivo: 0, electronico: 0, credito: total });
      continue;
    }
    const d = desglosarMedio(v.medio_pago, total);
    contado.efectivo += d.efectivo; contado.electronico += d.electronico; contado.total += total;
    movimientos.push({ ...base, categoria: "contado", efectivo: d.efectivo, electronico: d.electronico, credito: 0 });
  }

  for (const a of p.abonos) {
    const monto = Number(a.monto);
    const d = desglosarMedio(a.medio_pago, monto);
    const base = { id: a.id, tipo: "Abono" as const, fecha: a.fecha, cliente_id: a.cliente_id, usuario_id: a.cobrador_id, ruta_id: a.ruta_id ?? null, total: monto, efectivo: d.efectivo, electronico: d.electronico, credito: 0 };
    if (p.rutaId && a.ruta_id && a.ruta_id !== p.rutaId) {
      if (a.cobrador_id && equipo.has(a.cobrador_id)) {
        otrasRutas.total += monto; otrasRutas.efectivo += d.efectivo; otrasRutas.electronico += d.electronico; otrasRutas.cantidad += 1;
        movimientos.push({ ...base, categoria: "otra_ruta" });
      }
      continue;
    }
    if (!a.cobrador_id || !equipo.has(a.cobrador_id)) {
      externos.total += monto; externos.cantidad += 1;
      if (a.cobrador_id && !externos.cobradores.includes(a.cobrador_id)) externos.cobradores.push(a.cobrador_id);
      movimientos.push({ ...base, categoria: "externo" });
      continue;
    }
    if (a.cliente_id) visitados.add(a.cliente_id);
    const delDia = !!a.venta_id && ventasDelDia.has(a.venta_id);
    const sub = delDia ? abonosDia : abonosAnteriores;
    sub.efectivo += d.efectivo; sub.electronico += d.electronico; sub.total += monto;
    movimientos.push({ ...base, categoria: delDia ? "abono_dia" : "abono_anterior" });
  }

  const gastos = p.gastos.reduce((s, g) => s + Number(g.monto), 0);
  const efectivo = contado.efectivo + abonosDia.efectivo + abonosAnteriores.efectivo;
  const electronico = contado.electronico + abonosDia.electronico + abonosAnteriores.electronico;
  movimientos.sort((x, y) => (x.fecha < y.fecha ? 1 : -1));
  return {
    totalVentas, credito, contado, abonosDia, abonosAnteriores,
    cobrado: contado.total + abonosDia.total + abonosAnteriores.total,
    efectivo, electronico, gastos, efectivoNeto: efectivo - gastos,
    externos, otrasRutas, visitados: visitados.size, visitadosIds: Array.from(visitados), movimientos,
  };
}
export type CobrosRuta = ReturnType<typeof calcularCobrosRuta>;
