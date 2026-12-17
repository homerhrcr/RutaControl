import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatCRC, formatDate } from "@/lib/format";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

/** Ficha de solo lectura del cliente, para consultar su deuda y compras sin salir de la venta. */
export function FichaClienteVenta({
  open,
  onClose,
  clienteId,
  clienteNombre,
}: {
  open: boolean;
  onClose: () => void;
  clienteId: string | null;
  clienteNombre: string;
}) {
  const enabled = open && !!clienteId;

  const creditos = useQuery({
    queryKey: ["ficha-cliente-creditos", clienteId],
    enabled,
    refetchOnMount: "always",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("creditos")
        .select("id, fecha, fecha_limite, monto, saldo, venta_id, abonos(id, fecha, monto)")
        .eq("cliente_id", clienteId!)
        .order("fecha", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const ventas = useQuery({
    queryKey: ["ficha-cliente-ventas", clienteId],
    enabled,
    refetchOnMount: "always",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ventas")
        .select("id, fecha, metodo_pago, total, detalle_ventas(id, nombre_producto, cantidad, es_regalia)")
        .eq("cliente_id", clienteId!)
        .order("fecha", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  const listaCreditos = creditos.data ?? [];
  const listaVentas = ventas.data ?? [];
  const saldoTotal = listaCreditos.reduce((s, c) => s + Number(c.saldo ?? 0), 0);
  const creditosAbiertos = listaCreditos.filter((c) => Number(c.saldo ?? 0) > 0).length;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[90dvh] max-w-lg flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="space-y-0 border-b px-4 py-3">
          <DialogTitle className="break-words text-base">Ficha del cliente</DialogTitle>
          <p className="break-words text-xs text-muted-foreground">{clienteNombre}</p>
        </DialogHeader>

        <div className="min-w-0 flex-1 space-y-5 overflow-y-auto p-4">
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0 rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Saldo pendiente</div>
              <div className="break-words text-lg font-bold">{formatCRC(saldoTotal)}</div>
            </div>
            <div className="min-w-0 rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Créditos abiertos</div>
              <div className="text-lg font-bold">{creditosAbiertos}</div>
            </div>
          </div>

          <section className="min-w-0 space-y-2">
            <h3 className="text-sm font-semibold">Historial de créditos</h3>
            {creditos.isLoading && <p className="text-sm text-muted-foreground">Cargando créditos…</p>}
            {creditos.isError && <p className="text-sm text-destructive">No se pudo cargar el historial de créditos.</p>}
            {!creditos.isLoading && !creditos.isError && listaCreditos.length === 0 && (
              <p className="text-sm text-muted-foreground">Este cliente no tiene créditos.</p>
            )}
            <ul className="space-y-2">
              {listaCreditos.map((c) => {
                const pagado = Number(c.saldo ?? 0) <= 0;
                const abonos = [...(c.abonos ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha));
                return (
                  <li key={c.id} className="min-w-0 space-y-1 rounded-lg border p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 break-words font-medium">{formatDate(c.fecha)}</span>
                      <Badge variant={pagado ? "secondary" : "destructive"}>{pagado ? "Pagado" : "Pendiente"}</Badge>
                    </div>
                    <div className="break-words text-xs text-muted-foreground">
                      Monto {formatCRC(c.monto)} · Saldo {formatCRC(c.saldo)}
                      {c.fecha_limite && ` · Vence ${formatDate(c.fecha_limite)}`}
                    </div>
                    {abonos.length > 0 && (
                      <ul className="space-y-0.5 pt-1 text-xs text-muted-foreground">
                        {abonos.map((a) => (
                          <li key={a.id} className="break-words">
                            Abono {formatDate(a.fecha)}: {formatCRC(a.monto)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="min-w-0 space-y-2">
            <h3 className="text-sm font-semibold">Historial de ventas</h3>
            {ventas.isLoading && <p className="text-sm text-muted-foreground">Cargando ventas…</p>}
            {ventas.isError && <p className="text-sm text-destructive">No se pudo cargar el historial de ventas.</p>}
            {!ventas.isLoading && !ventas.isError && listaVentas.length === 0 && (
              <p className="text-sm text-muted-foreground">Este cliente no tiene ventas.</p>
            )}
            <ul className="space-y-2">
              {listaVentas.map((v) => {
                const esCredito = /cred/i.test(String(v.metodo_pago));
                return (
                  <li key={v.id} className="min-w-0 space-y-1 rounded-lg border p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 break-words font-medium">{formatDate(v.fecha)}</span>
                      <Badge variant={esCredito ? "destructive" : "secondary"}>{esCredito ? "Crédito" : "Contado"}</Badge>
                    </div>
                    <div className="font-semibold">{formatCRC(v.total)}</div>
                    <ul className="space-y-0.5 text-xs text-muted-foreground">
                      {(v.detalle_ventas ?? []).map((d) => (
                        <li key={d.id} className="break-words">
                          {d.cantidad} × {d.nombre_producto}
                          {d.es_regalia ? " (regalía)" : ""}
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
