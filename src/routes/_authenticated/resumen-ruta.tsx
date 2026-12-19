import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useClientes } from "@/lib/data";
import { useCargasCamion } from "@/lib/carga-camion";
import { desglosarMedio } from "@/lib/pago-mixto";
import { formatCRC, formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  esMetodoResumen,
  filtrarResumen,
  infoMetodo,
  type FilaCobro,
  type MetodoResumen,
} from "@/lib/resumen-ventas";

export const Route = createFileRoute("/_authenticated/resumen-ruta")({
  validateSearch: (s: Record<string, unknown>): { metodo?: MetodoResumen; ruta?: string } => ({
    metodo: esMetodoResumen(s.metodo) ? s.metodo : undefined,
    ruta: typeof s.ruta === "string" ? s.ruta : undefined,
  }),
  head: () => ({
    meta: [{ title: "Resumen de ruta — Ruta Directo" }],
  }),
  component: ResumenRutaPage,
});

function ResumenRutaPage() {
  const { metodo: metodoParam, ruta } = Route.useSearch();
  const metodo: MetodoResumen = metodoParam ?? "todas";
  const info = infoMetodo(metodo);
  const { user, isAdmin } = useAuth();
  const { data: cargas, isLoading: cargando } = useCargasCamion();
  const { data: clientes } = useClientes();

  // Mismas cargas en ruta que el dashboard de Iniciar Ruta
  const cargasEnRuta = (cargas ?? []).filter(
    (c) => c.estado === "en_ruta" && (isAdmin || c.vendedor_id === user?.id) && (!ruta || c.ruta_id === ruta),
  );
  const cargaIds = cargasEnRuta.map((c) => c.id);
  const vendedoresCarga = Array.from(new Set(cargasEnRuta.map((c) => c.vendedor_id).filter(Boolean))) as string[];

  const { data: movs, isLoading: cargandoMovs } = useQuery({
    queryKey: ["resumen-ruta", user?.id, cargaIds.join(","), vendedoresCarga.join(","), ruta ?? ""],
    enabled: !!user && cargas !== undefined,
    queryFn: async () => {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const desde = start.toISOString();
      let qv = supabase.from("ventas").select("id, fecha, total, cliente_id, metodo_pago, medio_pago");
      qv = cargaIds.length ? qv.in("carga_id", cargaIds) : qv.eq("vendedor_id", user!.id).gte("fecha", desde);
      const cobradores = vendedoresCarga.length ? vendedoresCarga : [user!.id];
      // solo abonos de la ruta elegida (el abono pertenece a la ruta del cliente)
      let qa = supabase.from("abonos").select("id, fecha, monto, cliente_id, medio_pago").in("cobrador_id", cobradores).gte("fecha", desde);
      if (ruta) qa = qa.eq("ruta_id", ruta);
      const [{ data: ventas, error: ev }, { data: abonos, error: ea }] = await Promise.all([
        qv,
        qa,
      ]);
      if (ev) throw ev;
      if (ea) throw ea;
      return { ventas: ventas ?? [], abonos: abonos ?? [] };
    },
  });

  const filasCobro = useMemo<FilaCobro[]>(() => {
    const nombreDe = new Map<string, string>();
    for (const c of clientes ?? []) nombreDe.set(c.id, c.nombre);
    const nombre = (id: string | null | undefined) => (id ? nombreDe.get(id) : undefined) ?? "Cliente sin nombre";
    const out: FilaCobro[] = [];
    for (const v of movs?.ventas ?? []) {
      const total = Number(v.total);
      if (v.metodo_pago === "credito") {
        out.push({ id: v.id, tipo: "Venta", fecha: v.fecha, cliente: nombre(v.cliente_id), total, partes: { efectivo: 0, sinpe: 0, credito: total } });
      } else {
        const d = desglosarMedio(v.medio_pago, total);
        out.push({ id: v.id, tipo: "Venta", fecha: v.fecha, cliente: nombre(v.cliente_id), total, partes: { efectivo: d.efectivo, sinpe: d.electronico, credito: 0 } });
      }
    }
    for (const a of movs?.abonos ?? []) {
      const monto = Number(a.monto);
      const d = desglosarMedio(a.medio_pago, monto);
      out.push({ id: a.id, tipo: "Abono", fecha: a.fecha, cliente: nombre(a.cliente_id), total: monto, partes: { efectivo: d.efectivo, sinpe: d.electronico, credito: 0 } });
    }
    return out.sort((x, y) => (x.fecha < y.fecha ? 1 : -1));
  }, [movs, clientes]);

  const filas = useMemo(() => filtrarResumen(filasCobro, metodo), [filasCobro, metodo]);
  const total = filas.reduce((s, f) => s + f.monto, 0);

  return (
    <div>
      <PageHeader title={info.titulo} subtitle="Resumen de la ruta en curso" />
      <div className="space-y-4 p-4 md:p-6">
        <Button variant="outline" size="sm" asChild className="gap-1.5">
          <Link to="/ruta">
            <ArrowLeft className="h-4 w-4" /> Volver a Iniciar Ruta
          </Link>
        </Button>

        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-xs text-muted-foreground">Total · {info.titulo}</p>
            <p className="text-2xl font-black">{formatCRC(total)}</p>
          </div>
          <p className="text-sm text-muted-foreground">{filas.length} {filas.length === 1 ? "movimiento" : "movimientos"}</p>
        </Card>

        {(cargando || cargandoMovs) && <p className="py-10 text-center text-sm text-muted-foreground">Cargando…</p>}

        {!(cargando || cargandoMovs) && (
          <div className="grid gap-2">
            {filas.map((f) => (
              <Card key={`${f.tipo}-${f.id}`} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{f.cliente}</p>
                  <p className="text-xs text-muted-foreground">
                    {f.tipo} · {formatDateTime(f.fecha)} · <span className="font-medium">{f.etiqueta}</span>
                  </p>
                </div>
                <p className="shrink-0 font-bold">{formatCRC(f.monto)}</p>
              </Card>
            ))}
            {filas.length === 0 && (
              <p className="py-10 text-center text-sm text-muted-foreground">No hay movimientos en esta categoría.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
