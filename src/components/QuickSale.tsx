import { esDelEquipo } from "@/lib/cobros-ruta";
import { useEffect, useMemo, useState } from "react";
import { normalizarTexto } from "@/lib/texto-busqueda";
import { registrarVenta, type CartItem, useVentasCliente, useCliente } from "@/lib/data";
import { useProductosCliente } from "@/lib/listas-precios";
import { EditarPrecioDialog } from "@/components/EditarPrecioDialog";
import { separarRegalia } from "@/lib/precios";
import { queueVenta } from "@/lib/offline";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { formatCRC } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tiquete, type TiqueteData } from "@/components/Tiquete";
import { toast } from "sonner";
import { Plus, Minus, Search, Repeat, X, Banknote, CreditCard, Pencil, ScanBarcode, Gift, History, HandCoins } from "lucide-react";
import { buscarPorCodigo, useLectorPistola, avisoLectura } from "@/lib/codigo-barras";
import { EscanerCamara } from "@/components/EscanerCamara";
import { cn } from "@/lib/utils";
import { useCargasCamion, usePendientesCamion, descontarPendientes, disponibleCamion } from "@/lib/carga-camion";
import { validarVentaRuta, estadoStockCamion } from "@/lib/carga-camion-calculos";
import { ordenarSegunCatalogo } from "@/lib/orden-productos";
import { useCreditosCliente } from "@/lib/data";
import { rutaDeCredito } from "@/lib/cobranza-rutas";
import { PagoCampos, pagoVacio, errorPago, useMedioPredeterminado, useGuardarComprobante, type PagoDatos } from "@/components/PagoCampos";
import { AbonoEnVenta, registrarAbonosVisita } from "@/components/AbonoEnVenta";
import { FichaClienteVenta } from "@/components/FichaClienteVenta";
import { AbonarCreditosVenta } from "@/components/AbonarCreditosVenta";
import { EditarClienteDialog } from "@/components/EditarClienteDialog";
import { esClienteContado } from "@/lib/cliente-contado";

const claveBorrador = (clienteId: string) => `lr_borrador_venta_${clienteId}`;

export function QuickSale({
  cliente: clienteProp,
  open,
  onClose,
  onDone,
}: {
  cliente: { id: string; nombre: string; ruta_id: string | null } | null;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const { user, isAdmin } = useAuth();
  const [editarOpen, setEditarOpen] = useState(false);
  const [datosEditados, setDatosEditados] = useState<{ id: string; nombre: string } | null>(null);
  // nombre actualizado al editar el cliente desde la venta (se ve al instante, sin salir)
  const cliente = clienteProp && datosEditados?.id === clienteProp.id ? { ...clienteProp, nombre: datosEditados.nombre } : clienteProp;
  const esContado = esClienteContado(cliente?.nombre);
  const { data: cargas } = useCargasCamion();
  const { data: pendientes = [] } = usePendientesCamion();
  const disponibles = (cargas ?? []).filter((c) => c.estado === "en_ruta" && (esDelEquipo(c, user?.id) || isAdmin));
  // El inventario queda fijado al camión en ruta de la ruta del cliente: lo que no va a bordo no se puede entregar.
  const deRuta = disponibles.filter((c) => c.ruta_id === cliente?.ruta_id);
  const carga = deRuta.find((c) => esDelEquipo(c, user?.id)) ?? deRuta[0];
  const inventario = carga ? descontarPendientes(carga, pendientes) : [];
  const { data: productos, listo: preciosListos, listaNombre, error: preciosError } = useProductosCliente(cliente?.id, carga?.ruta_id ?? cliente?.ruta_id ?? null);
  const { data: ventasPrev } = useVentasCliente(cliente?.id, 1);
  const { data: clienteFull } = useCliente(cliente?.id);
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [regaliaDe, setRegaliaDe] = useState<CartItem | null>(null);
  const [regaliaCant, setRegaliaCant] = useState("1");
  const [regaliaMotivo, setRegaliaMotivo] = useState("");
  const [search, setSearch] = useState("");
  const [descuento, setDescuento] = useState(0);
  const [busy, setBusy] = useState(false);
  const [tiquete, setTiquete] = useState<TiqueteData | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [metodoSel, setMetodoSel] = useState<"contado" | "credito">("contado");
  const [editPrecio, setEditPrecio] = useState<CartItem | null>(null);
  const [pago, setPago] = useState<PagoDatos>(pagoVacio);
  const [abonoMonto, setAbonoMonto] = useState(0);
  const [fichaOpen, setFichaOpen] = useState(false);
  const [abonarOpen, setAbonarOpen] = useState(false);
  const [salirOpen, setSalirOpen] = useState(false);
  const medioDefecto = useMedioPredeterminado();
  const guardarComprobante = useGuardarComprobante();
  const { data: creditosCliente = [] } = useCreditosCliente(cliente?.id);
  // Solo deudas de la ruta del camión: los saldos y abonos se mantienen separados por ruta.
  const creditosRuta = carga ? creditosCliente.filter((c) => rutaDeCredito(c) === carga.ruta_id) : [];

  useEffect(() => {
    setCart({});
    setDescuento(0);
    setSearch("");
    setConfirmOpen(false);
    setSalirOpen(false);
    setMetodoSel("contado");
    setPago(pagoVacio);
    setAbonoMonto(0);
    // Recupera la venta guardada como borrador para este cliente, si existe
    if (cliente?.id) {
      try {
        const raw = localStorage.getItem(claveBorrador(cliente.id));
        if (raw) {
          const b = JSON.parse(raw) as { cart: Record<string, CartItem>; descuento: number };
          if (b?.cart && Object.keys(b.cart).length) {
            setCart(b.cart);
            setDescuento(Number(b.descuento) || 0);
            toast.info("Se recuperó la venta que dejaste guardada");
          }
        }
      } catch { /* borrador inválido */ }
    }
  }, [cliente?.id]);

  /** Si hay productos en la venta, pide confirmar antes de salir. */
  function pedirSalir() {
    if (busy) return;
    if (Object.keys(cart).length > 0) setSalirOpen(true);
    else onClose();
  }
  function guardarBorrador() {
    if (cliente?.id) {
      try { localStorage.setItem(claveBorrador(cliente.id), JSON.stringify({ cart, descuento })); } catch { /* sin espacio */ }
    }
    setSalirOpen(false);
    toast.success("Venta guardada; la recuperas al volver a abrir este cliente");
    onClose();
  }
  function descartarBorrador() {
    if (cliente?.id) localStorage.removeItem(claveBorrador(cliente.id));
    setSalirOpen(false);
    reset();
    onClose();
  }

  // Recalcula los precios del carrito si cambian cliente, ruta o condiciones; avisa si cambia el importe.
  useEffect(() => {
    if (!preciosListos || !productos) return;
    setCart((prev) => {
      let cambio = false;
      const next: Record<string, CartItem> = {};
      for (const [id, it] of Object.entries(prev)) {
        // Un precio modificado manualmente por un administrador no se recalcula.
        if (it.precioModificado) { next[id] = it; continue; }
        const p = productos.find((x) => x.id === id);
        if (!p || !p.precioInfo.valido) { cambio = true; continue; }
        if (Number(p.precio) !== it.precio) cambio = true;
        next[id] = { ...it, precio: Number(p.precio) };
      }
      if (cambio) toast.warning("Los precios se recalcularon según el cliente y la ruta; revise el total");
      return cambio ? next : prev;
    });
  }, [productos, preciosListos]);

  const list = useMemo(() => {
    const arr = (productos ?? []).filter((p) =>
      normalizarTexto(p.nombre).includes(normalizarTexto(search)),
    );
    return ordenarSegunCatalogo(arr, productos ?? [], (p) => p.id);
  }, [productos, search]);

  const items = Object.values(cart);
  const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const total = Math.max(0, subtotal - descuento);
  const ventaValida = validarVentaRuta(carga, cliente?.ruta_id, inventario, items);
  const sinCamion = "No hay camión en ruta cargado para esta ruta. Realice la carga del camión antes de vender";

  function add(p: { id: string; nombre: string; precio: number; precioInfo?: { valido: boolean; mensaje: string } }, delta: number) {
    if (!carga) return toast.error(sinCamion);
    if (!preciosListos) return toast.error("No se han cargado los precios del cliente");
    if (delta > 0 && p.precioInfo && !p.precioInfo.valido) return toast.error(`${p.nombre}: ${p.precioInfo.mensaje}`);
    if (carga && delta > 0) {
      const disp = inventario.filter((d) => d.producto_id === p.id).reduce((s, d) => s + disponibleCamion(d), 0);
      const usado = (cart[p.id]?.cantidad ?? 0) + (cart[`${p.id}#regalia`]?.cantidad ?? 0);
      const resta = Math.round((disp - usado) * 1000) / 1000;
      if (resta <= 0) {
        toast.error("No hay más unidades disponibles en este camión");
        return;
      }
      // Si queda menos de lo que se quiere sumar (p. ej. 0,67 kg), se agrega solo lo que queda.
      if (delta > resta) {
        if (delta > 1) {
          toast.error(`Solo hay ${resta} disponibles en el camión`);
          return;
        }
        delta = resta;
      }
    }
    setCart((prev) => {
      const cur = prev[p.id]?.cantidad ?? 0;
      const next = Math.round((cur + delta) * 1000) / 1000;
      const copy = { ...prev };
      if (next <= 0) {
        delete copy[p.id];
      } else {
        copy[p.id] = { ...prev[p.id], producto_id: p.id, nombre: p.nombre, precio: prev[p.id]?.precio ?? Number(p.precio), cantidad: next };
      }
      return copy;
    });
  }

  const [camara, setCamara] = useState(false);
  function porCodigo(codigo: string) {
    const p = buscarPorCodigo(productos ?? [], codigo);
    if (!p) { avisoLectura(false); return toast.error(`Código ${codigo} no está registrado en ningún producto`); }
    avisoLectura(true);
    add(p as any, 1);
  }
  useLectorPistola(open && !!carga && !confirmOpen && !editPrecio && !fichaOpen && !abonarOpen && !editarOpen, porCodigo);

  function repeatLast() {
    if (!carga) return toast.error(sinCamion);
    if (!preciosListos) return toast.error("No se han cargado los precios del cliente");
    const last = ventasPrev?.[0];
    if (!last?.detalle_ventas?.length) {
      toast.info("Este cliente no tiene compras anteriores");
      return;
    }
    const next: Record<string, CartItem> = {};
    for (const d of last.detalle_ventas) {
      const producto = productos?.find((p) => p.id === d.producto_id);
      if (!d.producto_id || !producto || !producto.precioInfo.valido) continue;
      next[d.producto_id] = {
        producto_id: d.producto_id,
        nombre: d.nombre_producto,
        precio: Number(producto.precio),
        cantidad: (next[d.producto_id]?.cantidad ?? 0) + Number(d.cantidad),
      };
    }
    if (!validarVentaRuta(carga, cliente?.ruta_id, inventario, Object.values(next))) {
      return toast.error("El último pedido supera las existencias disponibles del camión");
    }
    setCart(next);
    toast.success("Último pedido cargado");
  }

  function reset() {
    if (cliente?.id) localStorage.removeItem(claveBorrador(cliente.id));
    setCart({});
    setDescuento(0);
    setSearch("");
    setConfirmOpen(false);
    setMetodoSel("contado");
    setPago(pagoVacio);
    setAbonoMonto(0);
  }

  /** Abono de la visita y comprobante adjunto: se guardan aunque no haya conexión. */
  async function extrasVisita(ventaId: string, medio: string | null, referencia: string | null) {
    if (!cliente || !user) return null;
    await guardarComprobante(pago.archivo, "ventas", ventaId);
    if (abonoMonto <= 0) return null;
    const r = await registrarAbonosVisita({ creditos: creditosRuta, monto: abonoMonto, cliente_id: cliente.id, cobrador_id: user.id, medio_pago: medio ?? (pago.medio || medioDefecto), referencia_pago: referencia ?? (pago.referencia.trim() || null) });
    toast.success(`Abono ${r.offline ? "guardado offline" : "registrado"} · ${formatCRC(r.aplicado)}`);
    return r;
  }

  async function finalizar(metodoPedido: "contado" | "credito") {
    const metodo = esContado ? "contado" : metodoPedido;
    if (!cliente || !user) return;
    if (!carga) return toast.error(sinCamion);
    if (!preciosListos) return toast.error("No se han cargado los precios del cliente");
    if (items.length === 0) return toast.error("Agrega al menos un producto");
    if (!ventaValida) return toast.error("La venta supera las existencias disponibles del camión de esta ruta");
    const errPago = (metodo === "contado" || abonoMonto > 0) ? errorPago(pago, (metodo === "contado" ? total : 0) + abonoMonto) : null;
    if (errPago) return toast.error(errPago);
    setBusy(true);
    let lat: number | null = null;
    let lng: number | null = null;
    try {
      const pos = await new Promise<GeolocationPosition>((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej, { timeout: 4000 }),
      );
      lat = pos.coords.latitude;
      lng = pos.coords.longitude;
    } catch {
      /* sin gps */
    }
    const ventaParams = {
      cliente_id: cliente.id,
      cliente_nombre: cliente.nombre,
      id: crypto.randomUUID(),
      ruta_id: carga.ruta_id,
      carga_id: carga.id,
      vendedor_id: user.id,
      items,
      descuento,
      metodo,
      fecha_limite:
        metodo === "credito"
          ? new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10)
          : null,
      lat,
      lng,
      medio_pago: metodo === "contado" ? (pago.medio || medioDefecto) : null,
      referencia_pago: metodo === "contado" ? (pago.referencia.trim() || null) : null,
    };

    if (!navigator.onLine) {
      await queueVenta(ventaParams);
      await extrasVisita(ventaParams.id, ventaParams.medio_pago, ventaParams.referencia_pago);
      toast.success(`Venta ${metodo} guardada offline · ${formatCRC(total)}`, {
        description: "Se sincronizará al recuperar conexión",
      });
      reset();
      onDone();
      onClose();
      setBusy(false);
      return;
    }

    try {
      const venta = await registrarVenta(ventaParams);
      toast.success(`Venta ${metodo} registrada · ${formatCRC(total)}`);
      const abono = await extrasVisita(venta.id, ventaParams.medio_pago, ventaParams.referencia_pago);
      setTiquete({
        venta_id: venta.id,
        cliente_id: cliente.id,
        fecha: venta.fecha ?? new Date().toISOString(),
        cliente_nombre: cliente.nombre,
        cliente_telefono: (clienteFull as any)?.telefono ?? null,
        vendedor:
          (user.user_metadata as any)?.full_name ||
          (user.user_metadata as any)?.name ||
          (user.email ? user.email.split("@")[0] : null),
        items,
        subtotal,
        descuento,
        total,
        metodo,
        fecha_limite: ventaParams.fecha_limite,
        medio_pago: ventaParams.medio_pago,
        referencia_pago: ventaParams.referencia_pago,
        abono: abono ? { monto: abono.aplicado, saldo: abono.saldo } : null,
      });
      reset();
      onDone();
      onClose();
    } catch (e: any) {
      if (navigator.onLine && !/fetch|network|conex|timeout/i.test(e?.message ?? "")) {
        toast.error(e?.message ?? "No se pudo registrar la venta");
        return;
      }
      // network failure fallback → queue
      await queueVenta(ventaParams);
      await extrasVisita(ventaParams.id, ventaParams.medio_pago, ventaParams.referencia_pago);
      toast.warning(`Sin conexión · Venta guardada offline · ${formatCRC(total)}`);
      reset();
      onDone();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <Dialog open={open} onOpenChange={(o) => !o && pedirSalir()}>
      <DialogContent className="flex h-[100dvh] max-w-lg flex-col gap-0 p-0 sm:h-[92vh]">
        <DialogHeader className="flex-row items-center justify-between space-y-0 border-b px-4 py-3">
          <div className="min-w-0">
            <DialogTitle className="truncate text-base">Venta rápida</DialogTitle>
            <div className="flex min-w-0 items-center gap-1">
              <p className="truncate text-xs text-muted-foreground">{cliente?.nombre}</p>
              <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" disabled={!cliente} aria-label="Editar cliente" title="Editar cliente" onClick={() => setEditarOpen(true)}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </div>
            <p className="truncate text-xs text-primary">{listaNombre}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button variant="outline" size="sm" className="gap-1.5" disabled={!cliente} onClick={() => setFichaOpen(true)}>
              <History className="h-4 w-4" /> Ver cliente
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5" disabled={!cliente} onClick={() => setAbonarOpen(true)}>
              <HandCoins className="h-4 w-4" /> Abonar
            </Button>
            <Button variant="ghost" size="icon" onClick={pedirSalir}>
              <X className="h-5 w-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="border-b px-3 py-2">
          <p className="mb-1 text-xs text-muted-foreground">Inventario de venta</p>
          {carga ? (
            <p className="rounded-md border bg-muted/40 px-2 py-2 text-sm font-medium">{`Camión · ${carga.rutas?.nombre} · ${carga.vehiculo || carga.fecha}`}</p>
          ) : (
            <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-2 py-2 text-sm text-destructive">{sinCamion}</p>
          )}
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
          <Button variant="outline" size="icon" disabled={!carga} onClick={() => setCamara(true)} className="shrink-0" aria-label="Leer código con la cámara">
            <ScanBarcode className="h-4 w-4" />
          </Button>
          <Button variant="secondary" disabled={!carga} onClick={repeatLast} className="shrink-0 gap-1.5">
            <Repeat className="h-4 w-4" /> Repetir
          </Button>
        </div>
        <EscanerCamara open={camara} onClose={() => setCamara(false)} onCodigo={porCodigo} />

        <div className="grid flex-1 grid-cols-2 gap-2 overflow-y-auto p-3 sm:grid-cols-3">
          {!preciosListos && <p className="col-span-full text-sm text-muted-foreground">{preciosError ? "No se pudieron cargar los precios del cliente." : "Cargando precios…"}</p>}
          {(carga ? list : []).map((p) => {
            const qty = cart[p.id]?.cantidad ?? 0;
            const libre = inventario.filter((d) => d.producto_id === p.id).reduce((s, d) => s + disponibleCamion(d), 0);
            const restante = Math.max(0, libre - qty);
            return (
              <div
                key={p.id}
                className={cn(
                  "flex flex-col rounded-xl border bg-card p-2.5 transition-colors",
                  qty > 0 && "border-primary ring-1 ring-primary",
                )}
              >
                <Button variant="ghost" disabled={!preciosListos || !p.precioInfo.valido || restante <= 0}
                  onClick={() => add(p, 1)}
                  className="h-auto flex flex-1 flex-col items-start whitespace-normal p-0 text-left"
                >
                  <span className="line-clamp-2 text-sm font-semibold leading-tight">{p.nombre}</span>
                  <span className="mt-1 text-sm font-bold text-primary">{p.precioInfo.valido ? formatCRC(p.precio) : "Sin precio"}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground" title={p.precioInfo.mensaje}>{p.precioInfo.mensaje}</span>
                  {carga && <span className={`text-xs ${estadoStockCamion(restante) !== "disponible" ? "stock-bajo" : "text-muted-foreground"}`}>{restante === 0 ? "Agotado para venta libre" : `Disponible para vender: ${restante}`}</span>}
                </Button>
                {qty > 0 ? (
                  <div className="mt-2 flex items-center justify-between">
                    <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => add(p, -1)}>
                      <Minus className="h-4 w-4" />
                    </Button>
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
                        if (v > libre) { toast.error(`Solo hay ${libre} disponibles en el camión`); e.target.value = String(qty); return; }
                        add(p, v - qty);
                      }}
                      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                    />
                    <Button size="icon" className="h-8 w-8" disabled={restante <= 0} onClick={() => add(p, 1)}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" className="mt-2 gap-1" disabled={!preciosListos || !p.precioInfo.valido || restante <= 0} onClick={() => add(p, 1)}>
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
            <Input
              type="number"
              className="h-9 w-28 text-right"
              value={descuento || ""}
              onChange={(e) => setDescuento(Number(e.target.value) || 0)}
              placeholder="0"
            />
          </div>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{items.length} producto(s)</span>
            <span className="text-2xl font-black">{formatCRC(total)}</span>
          </div>
          <Button
            size="lg"
            className="h-14 w-full gap-2 text-base"
            disabled={busy || !preciosListos || !ventaValida}
            onClick={() => setConfirmOpen(true)}
          >
            Confirmar venta · {formatCRC(total)}
          </Button>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={confirmOpen} onOpenChange={(o) => !busy && setConfirmOpen(o)}>
      <DialogContent className="flex max-h-[90dvh] max-w-md flex-col gap-0 p-0">
        <DialogHeader className="border-b px-4 py-3">
          <DialogTitle className="text-base">Confirmar venta</DialogTitle>
          <div className="flex min-w-0 items-center gap-1">
            <p className="truncate text-xs text-muted-foreground">{cliente?.nombre}</p>
            <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" disabled={!cliente} aria-label="Editar cliente" title="Editar cliente" onClick={() => setEditarOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {items.map((i) => (
              <div key={i.producto_id + ((i as any).esRegalia ? "#r" : "")} className="flex items-start justify-between gap-2 text-sm">
                <span className="flex-1">
                  <span className="font-medium">{i.cantidad}×</span> {i.nombre}
                  {i.precioModificado && (
                    <span
                      className="ml-1 rounded bg-warning/20 px-1 text-[10px] font-semibold text-warning"
                      title={`Precio original ${formatCRC(i.precioOriginal ?? 0)} · ${i.motivoModificacion ?? ""}`}
                    >
                      {(i as any).esRegalia ? "Regalía" : "Modificado"}
                    </span>
                  )}
                  <span className="block text-xs text-muted-foreground">{formatCRC(i.precio)} c/u</span>
                </span>
                <span className="font-semibold">{formatCRC(i.precio * i.cantidad)}</span>
                {!(i as any).esRegalia && <button
                  type="button"
                  className="-mt-1 rounded p-1.5 text-primary hover:bg-muted"
                  aria-label={`Regalía de ${i.nombre}`}
                  title="Dar parte de esta línea como regalía (₡0)"
                  onClick={() => { setRegaliaDe(i); setRegaliaCant("1"); setRegaliaMotivo(""); }}
                >
                  <Gift className="h-4 w-4" />
                </button>}
                {(i as any).esRegalia ? <button type="button" className="-mt-1 rounded p-1.5 text-destructive hover:bg-muted" aria-label={`Quitar regalía de ${i.nombre}`} title="Quitar regalía" onClick={() => setCart((prev) => { const c = { ...prev }; delete c[`${i.producto_id}#regalia`]; const base = c[i.producto_id]; c[i.producto_id] = base ? { ...base, cantidad: Math.round((base.cantidad + i.cantidad) * 1000) / 1000 } : { ...i, nombre: i.nombre.replace(/ \(Regalía\)$/, ""), precio: i.precioOriginal ?? 0, precioModificado: false, precioOriginal: undefined, motivoModificacion: undefined, esRegalia: undefined } as CartItem; return c; })}><X className="h-4 w-4" /></button> : <button
                  type="button"
                  className="-mt-1 rounded p-1.5 text-primary hover:bg-muted"
                  aria-label={`Cambiar precio de ${i.nombre}`}
                  title="Cambiar precio solo para esta venta"
                  onClick={() => setEditPrecio(i)}
                >
                  <Pencil className="h-4 w-4" />
                </button>}
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1 border-t pt-3 text-sm">
            {descuento > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Descuento</span>
                <span>− {formatCRC(descuento)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-black">
              <span>Total</span>
              <span>{formatCRC(total)}</span>
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-sm text-muted-foreground">Método de pago</p>
            <div className={`grid gap-2 ${esContado ? "grid-cols-1" : "grid-cols-2"}`}>
              <Button
                variant={metodoSel === "contado" ? "default" : "outline"}
                className="h-12 gap-2"
                onClick={() => setMetodoSel("contado")}
              >
                <Banknote className="h-5 w-5" /> Contado
              </Button>
              {!esContado && (
                <Button
                  variant={metodoSel === "credito" ? "default" : "outline"}
                  className="h-12 gap-2"
                  onClick={() => setMetodoSel("credito")}
                >
                  <CreditCard className="h-5 w-5" /> Crédito
                </Button>
              )}
            </div>
          </div>
          {(metodoSel === "contado" || abonoMonto > 0) && <div className="mt-3"><PagoCampos value={pago} onChange={setPago} total={(metodoSel === "contado" ? total : 0) + abonoMonto} /></div>}
          {!esContado && <div className="mt-3"><AbonoEnVenta creditos={creditosRuta} monto={abonoMonto} onMonto={setAbonoMonto} /></div>}
          {abonoMonto > 0 && (
            <div className="mt-3 rounded-lg bg-muted p-3 text-sm">
              <div className="flex justify-between"><span>Compra de hoy{metodoSel === "credito" ? " (a crédito)" : ""}</span><span>{formatCRC(metodoSel === "contado" ? total : 0)}</span></div>
              <div className="flex justify-between"><span>Abono a deuda anterior</span><span>{formatCRC(abonoMonto)}</span></div>
              <div className="flex justify-between font-black"><span>Total a cobrar</span><span>{formatCRC((metodoSel === "contado" ? total : 0) + abonoMonto)}</span></div>
            </div>
          )}
        </div>

        <div className="flex gap-2 border-t p-3">
          <Button variant="ghost" className="h-12" disabled={busy} onClick={() => setConfirmOpen(false)}>
            Volver
          </Button>
          <Button
            size="lg"
            className="h-12 flex-1 gap-2 text-base"
            disabled={busy || !preciosListos || !ventaValida}
            onClick={() => finalizar(metodoSel)}
          >
            Enviar venta
          </Button>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={salirOpen} onOpenChange={setSalirOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle className="text-base">¿Salir de la venta?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Tienes productos agregados ({items.length}). Elige qué hacer con esta venta.</p>
        <div className="flex flex-col gap-2">
          <Button onClick={guardarBorrador}>Guardar y salir</Button>
          <Button variant="destructive" onClick={descartarBorrador}>Descartar cambios</Button>
          <Button variant="outline" onClick={() => setSalirOpen(false)}>Cancelar, seguir vendiendo</Button>
        </div>
      </DialogContent>
    </Dialog>

    <EditarPrecioDialog
      linea={editPrecio}
      onClose={() => setEditPrecio(null)}
      onGuardar={(l) => setCart((prev) => ({ ...prev, [l.producto_id]: l }))}
    />

    <Dialog open={!!regaliaDe} onOpenChange={(o) => !o && setRegaliaDe(null)}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle className="text-base">Regalía en esta venta</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <p className="text-sm">{regaliaDe?.nombre} · en la venta: {regaliaDe?.cantidad}</p>
          <div className="space-y-1"><label className="text-xs text-muted-foreground">Cantidad a regalar</label><Input type="number" min={0} step="0.001" inputMode="decimal" value={regaliaCant} onChange={(e) => setRegaliaCant(e.target.value)} /></div>
          <div className="space-y-1"><label className="text-xs text-muted-foreground">Motivo (obligatorio)</label><Input value={regaliaMotivo} onChange={(e) => setRegaliaMotivo(e.target.value)} placeholder="Ej.: cliente nuevo, promoción" autoFocus /></div>
          <p className="text-xs text-muted-foreground">Sale del camión a ₡0, no genera venta ni utilidad y queda registrada con su motivo.</p>
          <Button className="w-full" onClick={() => {
            if (!regaliaDe) return;
            try {
              const { cobrada, regalia } = separarRegalia(regaliaDe, Number(regaliaCant.replace(",", ".")), regaliaMotivo);
              setCart((prev) => {
                const c = { ...prev }; const k = `${regaliaDe.producto_id}#regalia`;
                if (cobrada) c[regaliaDe.producto_id] = cobrada; else delete c[regaliaDe.producto_id];
                const ya = c[k];
                c[k] = ya ? { ...regalia, cantidad: Math.round((ya.cantidad + regalia.cantidad) * 1000) / 1000 } : regalia;
                return c;
              });
              setRegaliaDe(null); toast.success("Regalía agregada a la venta");
            } catch (e: any) { toast.error(e?.message ?? "No se pudo registrar la regalía"); }
          }}>Confirmar regalía</Button>
        </div>
      </DialogContent>
    </Dialog>

    <FichaClienteVenta
      open={fichaOpen && !!cliente}
      onClose={() => setFichaOpen(false)}
      clienteId={cliente?.id ?? null}
      clienteNombre={cliente?.nombre ?? ""}
    />

    <AbonarCreditosVenta
      open={abonarOpen && !!cliente}
      onClose={() => { setAbonarOpen(false); onDone(); }}
      clienteId={cliente?.id ?? ""}
      clienteNombre={cliente?.nombre ?? ""}
      creditos={creditosRuta}
      onEditarCliente={() => setEditarOpen(true)}
    />

    <EditarClienteDialog
      open={editarOpen}
      clienteId={cliente?.id ?? null}
      onClose={() => setEditarOpen(false)}
      onSaved={(d) => setDatosEditados(d)}
    />

    <Tiquete data={tiquete} open={!!tiquete} onClose={() => setTiquete(null)} />
    </>
  );
}
