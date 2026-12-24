import { expect, test } from "bun:test";
import { moverAPosicion, ordenarClientesManualmente } from "./orden-ruta";

const clientes = Array.from({ length: 45 }, (_, i) => ({ id: String(i + 1) }));
test("visitar, vender o abonar no cambia el orden manual de los clientes", () => {
  const filas = [
    { id: "a", cliente_rutas: [{ ruta_id: "ruta", orden: 3 }], posicion_aprendida: 1 },
    { id: "b", cliente_rutas: [{ ruta_id: "ruta", orden: 1 }], posicion_aprendida: 3 },
    { id: "c", cliente_rutas: [{ ruta_id: "ruta", orden: 2 }], posicion_aprendida: 2 },
  ];
  const atendidos = filas.map((c, i) => ({ ...c, visitado: true, venta: i, abono: 5000, posicion_aprendida: 3 - i }));
  expect(ordenarClientesManualmente(filas, "ruta").map((c) => c.id)).toEqual(["b", "c", "a"]);
  expect(ordenarClientesManualmente(atendidos, "ruta").map((c) => c.id)).toEqual(["b", "c", "a"]);
  expect(filas.map((c) => c.id)).toEqual(["a", "b", "c"]);
});
test("cada ruta usa su propia posición manual, sin tomar la de otra ruta", () => {
  const filas = [
    { id: "a", cliente_rutas: [{ ruta_id: "otra", orden: 1 }, { ruta_id: "ruta", orden: 2 }] },
    { id: "b", cliente_rutas: [{ ruta_id: "otra", orden: 2 }, { ruta_id: "ruta", orden: 1 }] },
    { id: "c", cliente_rutas: [{ ruta_id: "otra", orden: 0 }] },
  ];
  expect(ordenarClientesManualmente(filas, "ruta").map((c) => c.id)).toEqual(["b", "a", "c"]);
  expect(ordenarClientesManualmente(filas, "otra").map((c) => c.id)).toEqual(["c", "a", "b"]);
});
test("escribir posición 2 mueve el cliente 45 y desplaza los demás sin perder clientes", () => {
  const result = moverAPosicion(clientes, "45", 2);
  expect(result.map((c) => c.id)).toEqual(["1", "45", ...clientes.slice(1, 44).map((c) => c.id)]);
  expect(clientes[44].id).toBe("45");
});
test("mover hacia abajo o al principio conserva el orden relativo", () => {
  expect(moverAPosicion(clientes.slice(0, 4), "1", 4).map((c) => c.id)).toEqual(["2", "3", "4", "1"]);
  expect(moverAPosicion(clientes.slice(0, 4), "4", 1).map((c) => c.id)).toEqual(["4", "1", "2", "3"]);
});
test("posiciones fuera de rango se limitan y entradas inválidas no cambian el orden", () => {
  expect(moverAPosicion(clientes, "1", 999)[44].id).toBe("1");
  expect(moverAPosicion(clientes, "45", 0)[0].id).toBe("45");
  expect(moverAPosicion(clientes, "45", NaN)).toBe(clientes);
  expect(moverAPosicion(clientes, "45", 1.5)).toBe(clientes);
  expect(moverAPosicion(clientes, "missing", 2)).toBe(clientes);
});