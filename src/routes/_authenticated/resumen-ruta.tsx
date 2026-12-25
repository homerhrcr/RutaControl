import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useClientes, useRutas } from "@/lib/data";
import { HistorialCliente } from "@/components/HistorialCliente";
import { useCargasCamion } from "@/lib/carga-camion";
import { CATEGORIA_LABEL, esDelEquipo } from "@/lib/cobros-ruta";
import { useCobrosRuta, useNombresUsuarios } from "@/lib/ruta-equipo";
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
  validateSearch: (s: Record<string, unknown>): { metodo?: MetodoResumen; ruta?: string; carga?: string } => ({
    metodo: esMetodoResumen(s.metodo) ? s.metodo : undefined,
    ruta: typeof s.ruta === "string" ? s.ruta : undefined,
    carga: typeof s.carga === "string" ? s.carga : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Resumen de ruta — Ruta Directo" },
      { name: "description", content: "Detalle de ventas y cobros del equipo, externos y de otras rutas." },
      { property: "og:title", content: "Resumen de ruta — Ruta Directo" },
      { property: "og:description", content: "Detalle de ventas y cobros del equipo, externos y de otras rutas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResumenRutaPage,
});

function ResumenRutaPage() {
  const { metodo: metodoParam, ruta, carga } = Route.useSearch();
  const metodo: MetodoResumen = metodoParam ?? "todas";
  const info = infoMetodo(metodo);
  const { user, isAdmin } = useAuth();
  const { data: cargas, isLoading: cargando } = useCargasCamion();
  const { data: clientes } = useClientes();
  const { data: rutas } = useRutas();
  const [historial, setHistorial] = useState<{ id: string; nombre: string; rutaNombre?: string } | null>(null);

  // Mismas cargas en ruta que el dashboard de Iniciar Ruta
  const cargasEnRuta = (cargas ?? []).filter(
    (c) => (carga ? c.id === carga : c.estado === "en_ruta") && (isAdmin || esDelEquipo(c, user?.id)) && (!ruta || c.ruta_id === ruta),
  );
  const { data: cobros, isLoading: cargandoMovs, error } = useCobrosRuta(cargasEnRuta, ruta ?? null, cargas !== undefined);
  const nombreUsuario = useNombresUsuarios(cargasEnRuta, (cobros?.movimientos ?? []).map((m) => m.usuario_id).filter(Boolean) as string[]);

  const filasCobro = useMemo<FilaCobro[]>(() => {
    const nombreDe = new Map<string, string>();
    for (const c of clientes ?? []) nombreDe.set(c.id, c.nombre);
    return (cobros?.movimientos ?? []).map((m) => ({
      id: m.id,
      tipo: m.tipo,
      fecha: m.fecha,
      cliente: (m.cliente_id ? nombreDe.get(m.cliente_id) : undefined) ?? (m.tipo === "Venta" ? "Venta de contado" : "Cliente sin nombre"),
      total: m.total,
      partes: { efectivo: m.efectivo, sinpe: m.electronico, credito: m.credito },
      categoria: CATEGORIA_LABEL[m.categoria],
      usuario: m.usuario_id ? nombreUsuario(m.usuario_id) : undefined,
      externo: m.categoria === "externo",
      otraRuta: m.categoria === "otra_ruta",
      clienteId: m.cliente_id,
      rutaNombre: rutas?.find((r) => r.id === m.ruta_id)?.nombre ?? "Sin ruta identificada",
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cobros, clientes, rutas]);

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

        {metodo === "externos" && (
          <p className="rounded-lg border-2 border-warning p-3 text-sm">
            Abonos de esta ruta registrados por personas que no van en el camión. No se suman al efectivo que entrega el equipo de la ruta.
          </p>
        )}
        {metodo === "otras-rutas" && (
          <p className="rounded-lg border-2 border-warning p-3 text-sm">
            Cobros registrados por el equipo del camión a cuentas de otras rutas. No se suman a los indicadores ni al efectivo a entregar de esta ruta. Toque un cobro para ver el historial del cliente y su ruta.
          </p>
        )}
        {error && <p role="alert" className="text-destructive">No se pudieron consultar los cobros. Intente nuevamente.</p>}

        {(cargando || cargandoMovs) && <p className="py-10 text-center text-sm text-muted-foreground">Cargando…</p>}

        {!(cargando || cargandoMovs) && (
          <div className="grid gap-2">
            {filas.map((f) => {
              const contenido = <>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{f.cliente}</p>
                  {metodo === "otras-rutas" && <p className="text-sm font-medium">Ruta del cobro: {f.rutaNombre}</p>}
                  <p className="text-xs text-muted-foreground">
                    {f.tipo} · {formatDateTime(f.fecha)} · <span className="font-medium">{f.etiqueta}</span>
                  </p>
                  {(f.categoria || f.usuario) && (
                    <p className="text-xs text-muted-foreground">
                      {f.categoria}{f.categoria && f.usuario ? " · " : ""}{f.usuario ? `Registró: ${f.usuario}` : ""}
                    </p>
                  )}
                </div>
                <p className="shrink-0 font-bold">{formatCRC(f.monto)}</p>
              </>;
              return metodo === "otras-rutas" && f.clienteId ? (
                <button key={`${f.tipo}-${f.id}`} type="button" aria-label={`Ver cliente ${f.cliente} · ${f.rutaNombre}`} className="flex w-full items-center justify-between gap-3 rounded-xl border bg-card p-3 text-left shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setHistorial({ id: f.clienteId!, nombre: f.cliente, rutaNombre: f.rutaNombre })}>
                  {contenido}
                </button>
              ) : <Card key={`${f.tipo}-${f.id}`} className="flex items-center justify-between gap-3 p-3">{contenido}{metodo === "otras-rutas" && !f.clienteId && <span className="text-xs text-muted-foreground">Sin ficha de cliente vinculada</span>}</Card>;
            })}
            {filas.length === 0 && (
              <p className="py-10 text-center text-sm text-muted-foreground">No hay movimientos en esta categoría.</p>
            )}
          </div>
        )}
      </div>
      <HistorialCliente cliente={historial} open={!!historial} rutaNombre={historial?.rutaNombre} onClose={() => setHistorial(null)} />
    </div>
  );
}
