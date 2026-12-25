import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { calcularCobrosRuta, equipoDeCarga, type AbonoRuta, type CargaConEquipo } from "./cobros-ruta";

export interface CargaCobros extends CargaConEquipo { id: string; created_at: string; cerrada_en: string | null; estado: string }

/**
 * Dineros de una ruta desde que se abrió la carga (o de hoy si no hay carga).
 * La misma lectura alimenta Iniciar Ruta, su detalle y la liquidación.
 */
export function useCobrosRuta(cargas: CargaCobros[], rutaId: string | null, activo = true) {
  const { user } = useAuth();
  const cargaIds = cargas.map((c) => c.id);
  const equipo = cargas.length ? Array.from(new Set(cargas.flatMap(equipoDeCarga))) : user ? [user.id] : [];
  const desde = cargas.length ? cargas.map((c) => c.created_at).sort()[0]! : null;
  const hasta = cargas.length && cargas.every((c) => c.cerrada_en) ? cargas.map((c) => c.cerrada_en as string).sort().at(-1)! : null;
  return useQuery({
    queryKey: ["resumen-dia", user?.id, cargaIds.join(","), rutaId ?? "", equipo.join(","), hasta ?? ""],
    enabled: !!user && activo,
    queryFn: async () => {
      const inicio = new Date();
      inicio.setHours(0, 0, 0, 0);
      const d = desde ?? inicio.toISOString();
      let qv = supabase.from("ventas").select("id, fecha, total, cliente_id, metodo_pago, medio_pago, vendedor_id");
      qv = cargaIds.length ? qv.in("carga_id", cargaIds) : qv.eq("vendedor_id", user!.id).gte("fecha", d);
      let qa = supabase.from("abonos").select("id, fecha, monto, cliente_id, medio_pago, cobrador_id, ruta_id, creditos(venta_id, ruta_id, ventas(ruta_id))").gte("fecha", d);
      // Abonos de esta ruta; los antiguos sin ruta solo cuentan si los cobró el equipo.
      qa = rutaId ? qa.or(`ruta_id.eq.${rutaId},ruta_id.is.null${equipo.length ? `,cobrador_id.in.(${equipo.join(",")})` : ""}`) : qa.in("cobrador_id", equipo);
      let qg = supabase.from("gastos").select("monto").gte("fecha", d);
      if (rutaId) qg = qg.eq("ruta_id", rutaId);
      if (hasta) { qa = qa.lte("fecha", hasta); qg = qg.lte("fecha", hasta); }
      const leerAbonos = async () => {
        const filas = [];
        let offset = 0;
        for (;;) {
          const { data, error } = await qa.order("id").range(offset, offset + 999);
          if (error) throw error;
          if (!data?.length) break;
          filas.push(...data);
          offset += data.length;
        }
        return filas;
      };
      const [{ data: ventas, error: ev }, abonos, { data: gastos, error: eg }] = await Promise.all([qv, leerAbonos(), qg]);
      if (ev) throw ev;
      if (eg) throw eg;
      const filas: AbonoRuta[] = (abonos ?? [])
        .filter((a) => a.ruta_id || (a.cobrador_id && equipo.includes(a.cobrador_id)))
        .map((a) => ({ id: a.id, fecha: a.fecha, monto: a.monto, cliente_id: a.cliente_id, medio_pago: a.medio_pago, cobrador_id: a.cobrador_id, venta_id: a.creditos?.venta_id ?? null, ruta_id: a.creditos?.ruta_id ?? a.creditos?.ventas?.ruta_id ?? a.ruta_id }));
      return calcularCobrosRuta({ ventas: ventas ?? [], abonos: filas, gastos: gastos ?? [], equipo, rutaId });
    },
  });
}

/** Miembros activos de la empresa (solo los administradores pueden leerlos). */
export function useMiembrosEmpresa() {
  const { isAdmin, organizacionActiva } = useAuth();
  return useQuery({
    queryKey: ["miembros-empresa", organizacionActiva?.id],
    enabled: isAdmin && !!organizacionActiva,
    queryFn: async () => {
      const { data, error } = await supabase.from("organization_members").select("user_id, role").eq("estado", "active").eq("organization_id", organizacionActiva!.id);
      if (error) throw error;
      const ids = [...new Set((data ?? []).map((m) => m.user_id))];
      if (!ids.length) return [];
      const { data: perfiles, error: e } = await supabase.from("profiles").select("id, nombre").in("id", ids);
      if (e) throw e;
      return (perfiles ?? []).map((p) => ({ id: p.id, nombre: p.nombre, role: data?.find((m) => m.user_id === p.id)?.role ?? "vendedor" })).sort((a, b) => a.nombre.localeCompare(b.nombre));
    },
  });
}

/** Nombre de cada usuario que aparece en los cobros de una ruta (lo que el usuario puede ver). */
export function useNombresUsuarios(cargas: CargaConEquipo[], ids: string[]) {
  const { user, nombre } = useAuth();
  const clave = Array.from(new Set(ids)).sort().join(",");
  const { data } = useQuery({
    queryKey: ["nombres-usuarios", clave],
    enabled: !!clave,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id, nombre").in("id", clave.split(","));
      if (error) throw error;
      return data ?? [];
    },
  });
  const mapa = new Map<string, string>();
  for (const c of cargas) for (const e of c.cargas_camion_equipo ?? []) if (e.nombre) mapa.set(e.user_id, e.nombre);
  for (const p of data ?? []) mapa.set(p.id, p.nombre);
  if (user) mapa.set(user.id, nombre || "Yo");
  return (id: string | null | undefined, respaldo = "Otro usuario") => (id ? mapa.get(id) : undefined) ?? respaldo;
}
