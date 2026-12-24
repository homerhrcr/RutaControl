/** Only the position saved by the user in this route decides the client order. */
export function ordenarClientesManualmente<T extends {
  cliente_rutas?: { ruta_id: string; orden: number | null }[] | null;
}>(items: T[], rutaId: string): T[] {
  function posicion(item: T): number {
    const asignacion = item.cliente_rutas?.find((ruta) => ruta.ruta_id === rutaId);
    return asignacion?.orden ?? 9999;
  }
  return [...items].sort((a, b) => posicion(a) - posicion(b));
}

/** Move one client to a one-based position without changing the other clients' relative order. */
export function moverAPosicion<T extends { id: string }>(items: T[], id: string, posicion: number): T[] {
  const origen = items.findIndex((item) => item.id === id);
  if (origen < 0 || !Number.isInteger(posicion) || items.length === 0) return items;
  const destino = Math.max(0, Math.min(items.length - 1, posicion - 1));
  if (origen === destino) return items;
  const next = [...items];
  const [item] = next.splice(origen, 1);
  if (!item) return items;
  next.splice(destino, 0, item);
  return next;
}