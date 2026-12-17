import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queueOrdenRuta, syncQueue } from "@/lib/offline";

export interface PosicionAprendida {
  cliente_id: string;
  posicion: number;
}

/** Mapa cliente_id -> posición aprendida en la ruta (serializable para la caché sin conexión). */
export function useOrdenAprendido(rutaId?: string) {
  return useQuery({
    queryKey: ["orden-aprendido", rutaId ?? "none"],
    enabled: !!rutaId,
    queryFn: async (): Promise<Record<string, number>> => {
      if (!rutaId) return {};
      const { data, error } = await supabase
        .from("orden_ruta_aprendido")
        .select("cliente_id, posicion")
        .eq("ruta_id", rutaId);
      if (error) throw error;
      const map: Record<string, number> = {};
      for (const fila of data ?? []) map[fila.cliente_id] = Number(fila.posicion);
      return map;
    },
  });
}

/** Guarda el orden en la cola offline; se sincroniza enseguida si hay conexión. */
export async function guardarOrdenAprendido(rutaId: string, items: PosicionAprendida[], userId: string) {
  if (!items.length) return;
  await queueOrdenRuta({ id: crypto.randomUUID(), ruta_id: rutaId, items, usuario_id: userId });
  void syncQueue();
}
