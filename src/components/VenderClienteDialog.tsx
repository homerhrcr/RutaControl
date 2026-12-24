import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Minus, Search, Banknote, CreditCard, Pencil, X, ScanBarcode, Info } from "lucide-react";
import { registrarVenta, type CartItem, useCliente } from "@/lib/data";
import { useProductosCliente } from "@/lib/listas-precios";
import { queueVenta } from "@/lib/offline";
import { useAuth } from "@/lib/auth";
import { formatCRC } from "@/lib/format";
import { normalizarTexto } from "@/lib/texto-busqueda";
import { esClienteContado } from "@/lib/cliente-contado";
import { buscarPorCodigo, useLectorPistola, avisoLectura } from "@/lib/codigo-barras";
import { ordenarSegunCatalogo } from "@/lib/orden-productos";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EscanerCamara } from "@/components/EscanerCamara";
import { EditarPrecioDialog } from "@/components/EditarPrecioDialog";
import { Tiquete, type TiqueteData } from "@/components/Tiquete";
import { PagoCampos, pagoVacio, errorPago, useMedioPredeterminado, useGuardarComprobante, type PagoDatos } from "@/components/PagoCampos";

/** Venta a un cliente sin ruta ni camión: sale del inventario general. */
export function VenderClienteDialog({
  cliente,
  open,
  onOpenChange,
}: {
  cliente: { id: string; nombre: string } | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { user } = useAuth();
  const { data: clienteFull } = useCliente(cliente?.id);
  const { data: productos, listo, listaNombre, error: preciosError } = useProductosCliente(cliente?.id, null);
  const medioDefecto = useMedioPredeterminado();
  const guardarComprobante = useGuardarComprobante();
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [search, setSearch] = useState("");
  const [descuento, setDescuento] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [metodoSel, setMetodoSel] = useState<"contado" | "credito">("contado");
  const esContado = esClienteContado(cliente?.nombre);
  // El cliente de contado nunca se vende a crédito.
  const metodo = esContado ? "contado" : metodoSel;
  const [pago, setPago] = useState<PagoDatos>(pagoVacio);
  const [editPrecio, setEditPrecio] = useState<CartItem | null>(null);
  const [camara, setCamara] = useState(false);
  const [tiquete, setTiquete] = useState<TiqueteData | null>(null);

  function reset() {
    setCart({});
    setDescuento(0);
    setSearch("");
    setConfirmOpen(false);
    setMetodoSel("contado");
    setPago(pagoVacio);
  }
  useEffect(() => { if (open) reset(); }, [open, cliente?.id]);

  const existenciaDe = (id: string) => Number(productos?.find((p) => p.id === id)?.existencia ?? 0);

  const list = useMemo(() => {
    const arr = (productos ?? []).filter((p) => normalizarTexto(p.nombre).includes(normalizarTexto(search)));
    return ordenarSegunCatalogo(arr, productos ?? [], (p) => p.id);
  }, [productos, search]);

  const items = Object.values(cart);
  const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const total = Math.max(0, subtotal - descuento);
  const sinStock = items.some((i) => i.cantidad > existenciaDe(i.producto_id));

  function add(p: { id: string; nombre: string; precio: number; precioInfo?: { valido: boolean; mensaje: string } }, delta: number) {
    if (!listo) return toast.error("No se han cargado los precios del cliente");
    if (delta > 0 && p.precioInfo && !p.precioInfo.valido) return toast.error(`${p.nombre}: ${p.precioInfo.mensaje}`);
    const cur = cart[p.id]?.cantidad ?? 0;
    const next = Math.round((cur + delta) * 1000) / 1000;
    if (delta > 0 && next > existenciaDe(p.id)) return toast.error("No hay más unidades en el inventario general");
    setCart((prev) => {
      const copy = { ...prev };
      if (next <= 0) delete copy[p.id];
      else copy[p.id] = { ...prev[p.id], producto_id: p.id, nombre: p.nombre, precio: prev[p.id]?.precio ?? Number(p.precio), cantidad: next };
      return copy;
    });
  }

  function porCodigo(codigo: string) {
    const p = buscarPorCodigo(productos ?? [], codigo);
    if (!p) { avisoLectura(false); return toast.error(`Código ${codigo} no está registrado en ningún producto`); }
    avisoLectura(true);
    add(p as any, 1);
  }
  useLectorPistola(open && !confirmOpen && !editPrecio, porCodigo);

  async function finalizar() {
    if (!cliente || !user) return;
    if (!listo) return toast.error("No se han cargado los precios del cliente");
    if (items.length === 0) return toast.error("Agrega al menos un producto");
    if (sinStock) return toast.error("La venta supera las existencias del inventario general");
    const errPago = metodo === "contado" ? errorPago(pago, total) : null;
    if (errPago) return toast.error(errPago);
    setBusy(true);
    const params = {
      cliente_id: cliente.id,
      cliente_nombre: cliente.nombre,
      id: crypto.randomUUID(),
      ruta_id: null,
      carga_id: null,
      vendedor_id: user.id,
      items,
      descuento,
      metodo,
      fecha_limite: metodo === "credito" ? new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10) : null,
      lat: null,
      lng: null,
      medio_pago: metodo === "contado" ? (pago.medio || medioDefecto) : null,
      referencia_pago: metodo === "contado" ? (pago.referencia.trim() || null) : null,
    };
    try {
      if (!navigator.onLine) {
        await queueVenta(params);
        await guardarComprobante(pago.archivo, "ventas", params.id);
        toast.success(`Venta ${metodo} guardada offline · ${formatCRC(total)}`, { description: "Se sincronizará al recuperar conexión" });
        reset();
        onOpenChange(false);
        return;
      }
      const venta = await registrarVenta(params);
      await guardarComprobante(pago.archivo, "ventas", venta.id);
      toast.success(`Venta ${metodo} registrada · ${formatCRC(total)}`);
      setTiquete({
        venta_id: venta.id,
        cliente_id: cliente.id,
        fecha: venta.fecha ?? new Date().toISOString(),
        cliente_nombre: cliente.nombre,
        cliente_telefono: (clienteFull as any)?.telefono ?? null,
        vendedor: (user.user_metadata as any)?.full_name || (user.user_metadata as any)?.name || (user.email ? user.email.split("@")[0] : null),
        items,
        subtotal,
        descuento,
        total,
        metodo,
        fecha_limite: params.fecha_limite,
        medio_pago: params.medio_pago,
        referencia_pago: params.referencia_pago,
        abono: null,
      });
      reset();
      onOpenChange(false);
    } catch (e: any) {
      if (navigator.onLine && !/fetch|network|conex|timeout/i.test(e?.message ?? "")) {
        toast.error(e?.message ?? "No se pudo registrar la venta");
        return;
      }
      await queueVenta(params);
      toast.warning(`Sin conexión · Venta guardada offline · ${formatCRC(total)}`);
      reset();
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
        <DialogContent className="flex h-[100dvh] max-w-lg flex-col gap-0 p-0 sm:h-[92vh]">
          <DialogHeader className="space-y-0 border-b px-4 py-3 pr-12">
            <DialogTitle className="truncate text-base">Vender a {cliente?.nombre}</DialogTitle>
            <p className="truncate text-xs text-primary">{listaNombre}</p>
          </DialogHeader>

          <div className="flex items-start gap-2 border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Venta sin ruta: las unidades salen del inventario general, no de un camión.</span>
          </div>

          <div className="flex items-center gap-2 border-b p-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar o pistolear código…"
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && search.trim() && buscarPorCodigo(productos ?? [], search)) { e.preventDefault(); porCodigo(search); setSearch(""); }
                }}
              />
            </div>
            <Button variant="outline" size="icon" onClick={() => setCamara(true)} className="shrink-0" aria-label="Leer código con la cámara">
              <ScanBarcode className="h-4 w-4" />
            </Button>
          </div>
          <EscanerCamara open={camara} onClose={() => setCamara(false)} onCodigo={porCodigo} />

          <div className="grid flex-1 grid-cols-2 content-start gap-2 overflow-y-auto p-3 sm:grid-cols-3">
            {!listo && <p className="col-span-full text-sm text-muted-foreground">{preciosError ? "No se pudieron cargar los precios del cliente." : "Cargando precios…"}</p>}
            {list.map((p) => {
              const qty = cart[p.id]?.cantidad ?? 0;
              const restante = Math.max(0, Number(p.existencia) - qty);
              return (
                <div key={p.id} className={cn("flex flex-col rounded-xl border bg-card p-2.5", qty > 0 && "border-primary ring-1 ring-primary")}>
                  <Button variant="ghost" disabled={!listo || !p.precioInfo.valido || restante <= 0} onClick={() => add(p, 1)} className="h-auto flex flex-1 flex-col items-start whitespace-normal p-0 text-left">
                    <span className="line-clamp-2 text-sm font-semibold leading-tight">{p.nombre}</span>
                    <span className="mt-1 text-sm font-bold text-primary">{p.precioInfo.valido ? formatCRC(p.precio) : "Sin precio"}</span>
                    <span className="text-xs text-muted-foreground">{restante <= 0 ? "Agotado" : `Disponible: ${restante}`}</span>
                  </Button>
                  {qty > 0 ? (
                    <div className="mt-2 flex items-center justify-between">
                      <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => add(p, -1)}><Minus className="h-4 w-4" /></Button>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min={0}
                        aria-label={`Cantidad de ${p.nombre}`}
                        className="w-16 rounded-md border bg-background px-1 py-1 text-center text-base font-bold"
                        key={`${p.id}-${qty}`}
                        defaultValue={qty}
                        onBlur={(e) => {
                          const v = Number(e.target.value.replace(",", "."));
                          if (!Number.isFinite(v) || v < 0) { e.target.value = String(qty); return; }
                          if (v > Number(p.existencia)) { toast.error(`Solo hay ${p.existencia} disponibles`); e.target.value = String(qty); return; }
                          add(p, v - qty);
                        }}
                        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                      />
                      <Button size="icon" className="h-8 w-8" disabled={restante <= 0} onClick={() => add(p, 1)}><Plus className="h-4 w-4" /></Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" className="mt-2 gap-1" disabled={!listo || !p.precioInfo.valido || restante <= 0} onClick={() => add(p, 1)}>
                      <Plus className="h-4 w-4" /> Agregar
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t bg-card p-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <label className="text-sm text-muted-foreground">Descuento</label>
              <Input type="number" className="h-9 w-28 text-right" value={descuento || ""} onChange={(e) => setDescuento(Number(e.target.value) || 0)} placeholder="0" />
            </div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{items.length} producto(s)</span>
              <span className="text-2xl font-black">{formatCRC(total)}</span>
            </div>
            <Button size="lg" className="h-14 w-full gap-2 text-base" disabled={busy || !listo || items.length === 0 || sinStock} onClick={() => setConfirmOpen(true)}>
              Confirmar venta · {formatCRC(total)}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmOpen} onOpenChange={(o) => !busy && setConfirmOpen(o)}>
        <DialogContent className="flex max-h-[90dvh] max-w-md flex-col gap-0 p-0">
          <DialogHeader className="border-b px-4 py-3">
            <DialogTitle className="text-base">Confirmar venta</DialogTitle>
            <p className="truncate text-xs text-muted-foreground">{cliente?.nombre}</p>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="space-y-2">
              {items.map((i) => (
                <div key={i.producto_id} className="flex items-start justify-between gap-2 text-sm">
                  <span className="flex-1">
                    <span className="font-medium">{i.cantidad}×</span> {i.nombre}
                    {i.precioModificado && <span className="ml-1 rounded bg-warning/20 px-1 text-[10px] font-semibold text-warning">Modificado</span>}
                    <span className="block text-xs text-muted-foreground">{formatCRC(i.precio)} c/u</span>
                  </span>
                  <span className="font-semibold">{formatCRC(i.precio * i.cantidad)}</span>
                  <button type="button" className="-mt-1 rounded p-1.5 text-primary hover:bg-muted" aria-label={`Cambiar precio de ${i.nombre}`} title="Cambiar precio solo para esta venta" onClick={() => setEditPrecio(i)}>
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button type="button" className="-mt-1 rounded p-1.5 text-destructive hover:bg-muted" aria-label={`Quitar ${i.nombre}`} onClick={() => setCart((prev) => { const c = { ...prev }; delete c[i.producto_id]; return c; })}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1 border-t pt-3 text-sm">
              {descuento > 0 && <div className="flex justify-between text-muted-foreground"><span>Descuento</span><span>− {formatCRC(descuento)}</span></div>}
              <div className="flex justify-between text-lg font-black"><span>Total</span><span>{formatCRC(total)}</span></div>
            </div>
            <div className="mt-5">
              <p className="mb-2 text-sm text-muted-foreground">Método de pago</p>
              <div className={`grid gap-2 ${esContado ? "grid-cols-1" : "grid-cols-2"}`}>
                <Button variant={metodo === "contado" ? "default" : "outline"} className="h-12 gap-2" onClick={() => setMetodoSel("contado")}><Banknote className="h-5 w-5" /> Contado</Button>
                {!esContado && <Button variant={metodo === "credito" ? "default" : "outline"} className="h-12 gap-2" onClick={() => setMetodoSel("credito")}><CreditCard className="h-5 w-5" /> Crédito</Button>}
              </div>
            </div>
            {metodo === "contado" && <div className="mt-3"><PagoCampos value={pago} onChange={setPago} total={total} /></div>}
          </div>
          <div className="flex gap-2 border-t p-3">
            <Button variant="ghost" className="h-12" disabled={busy} onClick={() => setConfirmOpen(false)}>Volver</Button>
            <Button size="lg" className="h-12 flex-1 gap-2 text-base" disabled={busy || items.length === 0 || sinStock} onClick={finalizar}>Enviar venta</Button>
          </div>
        </DialogContent>
      </Dialog>

      <EditarPrecioDialog linea={editPrecio} onClose={() => setEditPrecio(null)} onGuardar={(l) => setCart((prev) => ({ ...prev, [l.producto_id]: l }))} />
      <Tiquete data={tiquete} open={!!tiquete} onClose={() => setTiquete(null)} />
    </>
  );
}
