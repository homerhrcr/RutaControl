import { expect, test } from "bun:test";
import { calcularCobrosRuta, equipoDeCarga, esDelEquipo } from "./cobros-ruta";
import { filtrarResumen } from "./resumen-ventas";

const carga = { vendedor_id: "freddy", cargas_camion_equipo: [{ user_id: "ana" }] };
const ventas = [
  { id: "v1", fecha: "2026-12-24T15:00:00Z", total: 10000, cliente_id: null, metodo_pago: "contado", medio_pago: "Efectivo" },
  { id: "v2", fecha: "2026-12-24T15:10:00Z", total: 6000, cliente_id: "c1", metodo_pago: "credito", medio_pago: null },
  { id: "v3", fecha: "2026-12-24T15:20:00Z", total: 4000, cliente_id: "c2", metodo_pago: "contado", medio_pago: "SINPE" },
];
const abono = (id, cobrador_id, monto, venta_id, cliente_id = "c1") => ({ id, fecha: "2026-12-24T16:00:00Z", monto, cliente_id, medio_pago: "Efectivo", cobrador_id, venta_id });

test("el equipo del camión es el responsable más los acompañantes confirmados", () => {
  expect(equipoDeCarga(carga)).toEqual(["freddy", "ana"]);
  expect(esDelEquipo(carga, "ana")).toBe(true);
  expect(esDelEquipo(carga, "susan")).toBe(false);
  expect(esDelEquipo(carga, undefined)).toBe(false);
});

test("los cobros de todo el equipo del camión suman al efectivo de la ruta", () => {
  const r = calcularCobrosRuta({ ventas, abonos: [abono("a1", "freddy", 2000, "v2"), abono("a2", "ana", 5000, "vieja")], gastos: [], equipo: equipoDeCarga(carga) });
  expect(r.efectivo).toBe(17000);
  expect(r.electronico).toBe(4000);
  expect(r.externos.total).toBe(0);
});

test("un cobro de alguien fuera del equipo queda aparte y no suma al efectivo a entregar", () => {
  const r = calcularCobrosRuta({ ventas, abonos: [abono("a1", "freddy", 2000, "v2"), abono("a2", "susan", 5000, "vieja", "c9")], gastos: [], equipo: equipoDeCarga(carga) });
  expect(r.externos).toEqual({ total: 5000, cantidad: 1, cobradores: ["susan"] });
  expect(r.efectivo).toBe(12000);
  expect(r.efectivoNeto).toBe(12000);
  expect(r.cobrado).toBe(16000);
  expect(r.visitados).toBe(2);
  expect(r.movimientos.find((m) => m.id === "a2")?.categoria).toBe("externo");
});

test("separa contado del día, abonos a ventas del día y abonos de cuentas anteriores", () => {
  const r = calcularCobrosRuta({ ventas, abonos: [abono("a1", "freddy", 2000, "v2"), abono("a2", "ana", 5000, "vieja"), abono("a3", "ana", 1500, null)], gastos: [], equipo: equipoDeCarga(carga) });
  expect(r.contado).toEqual({ efectivo: 10000, electronico: 4000, total: 14000 });
  expect(r.abonosDia.total).toBe(2000);
  expect(r.abonosAnteriores.total).toBe(6500);
  expect(r.totalVentas).toBe(20000);
  expect(r.credito).toBe(6000);
});

test("el efectivo a entregar descuenta los gastos de la ruta", () => {
  const r = calcularCobrosRuta({ ventas, abonos: [], gastos: [{ monto: 3000 }, { monto: "500" }], equipo: ["freddy"] });
  expect(r.gastos).toBe(3500);
  expect(r.efectivoNeto).toBe(6500);
});

test("un cobro del equipo a otra ruta tiene ficha aparte y no altera ningún indicador de esta ruta", () => {
  const base = { ventas, abonos: [], gastos: [{ monto: 500 }], equipo: equipoDeCarga(carga), rutaId: "jueves" };
  const original = calcularCobrosRuta(base);
  const r = calcularCobrosRuta({ ...base, abonos: [
    { ...abono("otra-efectivo", "ana", 7000, "vieja", "otro-cliente"), ruta_id: "sabado" },
    { ...abono("otra-sinpe", "freddy", 3000, "vieja", "otro-cliente"), medio_pago: "SINPE", ruta_id: "sabado" },
  ] });
  expect(r.otrasRutas).toEqual({ total: 10000, efectivo: 7000, electronico: 3000, cantidad: 2 });
  for (const indicador of ["efectivo", "electronico", "cobrado", "efectivoNeto", "totalVentas", "credito", "visitados"])
    expect(r[indicador]).toBe(original[indicador]);
  expect(r.abonosAnteriores.total).toBe(0);
  expect(r.externos.total).toBe(0);
  expect(r.movimientos[0].categoria).toBe("otra_ruta");
  expect(r.movimientos[0].ruta_id).toBe("sabado");
});

test("los cobros de otra ruta no se mezclan con externos ni con los cobros propios", () => {
  const r = calcularCobrosRuta({ ventas: [], equipo: ["freddy"], gastos: [], rutaId: "jueves", abonos: [
    { ...abono("propio", "freddy", 2000, "vieja"), ruta_id: "jueves" },
    { ...abono("externo", "susan", 5000, "vieja"), ruta_id: "jueves" },
    { ...abono("ajeno", "susan", 9000, "vieja"), ruta_id: "sabado" },
  ] });
  expect(r.efectivoNeto).toBe(2000);
  expect(r.externos.total).toBe(5000);
  expect(r.otrasRutas.total).toBe(0);
  expect(r.movimientos.map(m => m.id)).not.toContain("ajeno");
});

test("el listado de otras rutas conserva cliente y ruta y queda fuera de todos los demás resúmenes", () => {
  const fila = { id: "a1", tipo: "Abono", fecha: "2026-12-24", cliente: "Ana", clienteId: "c1", rutaNombre: "Ruta Sábado", total: 7000, partes: { efectivo: 7000, sinpe: 0, credito: 0 }, otraRuta: true };
  const listado = filtrarResumen([fila], "otras-rutas");
  expect(listado).toHaveLength(1);
  expect(listado[0]).toMatchObject({ clienteId: "c1", rutaNombre: "Ruta Sábado", monto: 7000 });
  for (const metodo of ["efectivo", "sinpe", "credito", "externos", "todas"])
    expect(filtrarResumen([fila], metodo)).toEqual([]);
});
