import { useEffect, useState } from "react";
import { registrarAbono, useInvalidate } from "@/lib/data";
import { queueAbono } from "@/lib/offline";
import { useAuth } from "@/lib/auth";
import { formatCRC, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { HandCoins, Pencil } from "lucide-react";
import { PagoCampos, pagoVacio, errorPago, useMedioPredeterminado, useGuardarComprobante, type PagoDatos } from "@/components/PagoCampos";

type CreditoAbonable = { id: string; fecha: string; fecha_limite?: string | null; saldo: number | string };

/** Abonos a créditos pendientes del cliente, aplicados desde la venta sin salir de ella. */
export function AbonarCreditosVenta({
  open,
  onClose,
  clienteId,
  clienteNombre,
  creditos,
  onEditarCliente,
}: {
  open: boolean;
  onClose: () => void;
  clienteId: string;
  clienteNombre: string;
  creditos: CreditoAbonable[];
  onEditarCliente?: () => void;
}) {
  const { user } = useAuth();
  const invalidar = useInvalidate();
  const medioDefecto = useMedioPredeterminado();
  const guardarComprobante = useGuardarComprobante();
  const [montos, setMontos] = useState<Record<string, string>>({});
  const [pago, setPago] = useState<PagoDatos>(pagoVacio);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setMontos({});
      setPago(pagoVacio);
    }
  }, [open]);

  function montoDe(id: string, saldo: number): number {
    const v = Number((montos[id] ?? "").replace(",", "."));
    if (!Number.isFinite(v) || v <= 0) return 0;
    return Math.min(v, saldo);
  }

  function setMonto(id: string, valor: string) {
    setMontos((prev) => ({ ...prev, [id]: valor }));
  }

  const saldoTotal = creditos.reduce((s, c) => s + Number(c.saldo), 0);
  const total = creditos.reduce((s, c) => s + montoDe(c.id, Number(c.saldo)), 0);

  async function abonar() {
    if (!user) return;
    const seleccion = creditos
      .map((c) => ({ credito: c, monto: montoDe(c.id, Number(c.saldo)) }))
      .filter((x) => x.monto > 0);
    if (seleccion.length === 0) return toast.error("Ingresa el monto a abonar en al menos un crédito");
    const errPago = errorPago(pago, total);
    if (errPago) return toast.error(errPago);
    setBusy(true);
    try {
      let offline = false;
      let primero = true;
      for (const { credito, monto } of seleccion) {
        const params = {
          id: crypto.randomUUID(),
          credito_id: credito.id,
          cliente_id: clienteId,
          monto,
          cobrador_id: user.id,
          saldoActual: Number(credito.saldo),
          medio_pago: pago.medio || medioDefecto,
          referencia_pago: pago.referencia.trim() || null,
        };
        if (primero) {
          await guardarComprobante(pago.archivo, "abonos", params.id);
          primero = false;
        }
        if (!navigator.onLine) {
          await queueAbono(params);
          offline = true;
        } else {
          try {
            await registrarAbono(params);
          } catch {
            await queueAbono(params);
            offline = true;
          }
        }
      }
      toast.success(`Abono ${offline ? "guardado offline" : "registrado"} · ${formatCRC(total)}`);
      setMontos({});
      setPago(pagoVacio);
      invalidar(["creditos-cliente", "ficha-cliente-creditos", "creditos", "abonos"]);
      onClose();
    } catch (e: any) {
      toast.error(e?.message ?? "Error al registrar abono");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="flex max-h-[90dvh] max-w-md flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="space-y-0 border-b px-4 py-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            <HandCoins className="h-4 w-4" /> Abonar a créditos
          </DialogTitle>
          <DialogDescription className="break-words text-xs text-muted-foreground">
            {clienteNombre} · Saldo pendiente {formatCRC(saldoTotal)}
          </DialogDescription>
          {onEditarCliente && (
            <Button type="button" variant="outline" size="sm" className="mt-2 h-8 gap-1.5" onClick={onEditarCliente}>
              <Pencil className="h-3.5 w-3.5" /> Editar cliente
            </Button>
          )}
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {creditos.length === 0 ? (
            <p className="text-sm text-muted-foreground">Este cliente no tiene créditos pendientes en esta ruta.</p>
          ) : (
            <ul className="space-y-2">
              {creditos.map((c) => {
                const saldo = Number(c.saldo);
                return (
                  <li key={c.id} className="min-w-0 space-y-2 rounded-lg border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium">Crédito del {formatDate(c.fecha)}</p>
                        {c.fecha_limite && <p className="break-words text-xs text-muted-foreground">Vence {formatDate(c.fecha_limite)}</p>}
                      </div>
                      <p className="shrink-0 text-sm font-bold text-destructive">{formatCRC(saldo)}</p>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        placeholder="₡0"
                        aria-label={`Abono al crédito del ${formatDate(c.fecha)}`}
                        className="h-10 min-w-0 flex-1 text-base"
                        value={montos[c.id] ?? ""}
                        onChange={(e) => setMonto(c.id, e.target.value)}
                      />
                      <Button type="button" variant="secondary" className="h-10 shrink-0" onClick={() => setMonto(c.id, String(saldo))}>
                        Todo
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {total > 0 && (
            <>
              <div className="flex justify-between rounded-lg bg-muted p-3 text-sm font-black">
                <span>Total a abonar</span>
                <span>{formatCRC(total)}</span>
              </div>
              <PagoCampos value={pago} onChange={setPago} total={total} />
            </>
          )}
        </div>

        <div className="border-t p-3">
          <Button size="lg" className="h-12 w-full" disabled={busy || total <= 0} onClick={abonar}>
            Registrar abono · {formatCRC(total)}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
