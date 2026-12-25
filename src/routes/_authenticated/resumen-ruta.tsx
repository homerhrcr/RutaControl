import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useClientes } from "@/lib/data";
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
    (c) => c.estado === "en_ruta" && (isAdmin || esDelEquipo(c, user?.id)) && (!ruta || c.ruta_id === ruta),
  );
  const { data: cobros, isLoading: cargandoMovs } = useCobrosRuta(cargasEnRuta, ruta ?? null, cargas !== undefined);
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
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cobros, clientes]);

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
                  {(f.categoria || f.usuario) && (
                    <p className="text-xs text-muted-foreground">
                      {f.categoria}{f.categoria && f.usuario ? " · " : ""}{f.usuario ? `Registró: ${f.usuario}` : ""}
                    </p>
                  )}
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
