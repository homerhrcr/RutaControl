import { desglosarMedio } from "@/lib/pago-mixto";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { normalizarTexto } from "@/lib/texto-busqueda";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRutas, useClientes, useInvalidate, guardarOrdenRuta } from "@/lib/data";
import { useSolicitudesDevolucion } from "@/lib/solicitudes-devolucion";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { QuickSale } from "@/components/QuickSale";
import { EntregarPedido, PEDIDO_ENTREGA_SELECT } from "@/components/EntregarPedido";
import { AbonoDialog } from "@/components/AbonoDialog";
import { HistorialCliente } from "@/components/HistorialCliente";
import { MapaRutas } from "@/components/MapaRutas";
import { OrdenRuta } from "@/components/OrdenRuta";
import { moverAPosicion } from "@/lib/orden-ruta";
import { useOrdenAprendido, guardarOrdenAprendido } from "@/lib/orden-aprendido";
import { useCargasCamion, usePendientesCamion, descontarPendientes, disponibleCamion } from "@/lib/carga-camion";
import { FinalizarRutaButton } from "@/components/EstadoRuta";
import { useOnline } from "@/lib/offline";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCRC } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MetodoResumen } from "@/lib/resumen-ventas";
import { toast } from "sonner";
import {
  Search,
  Zap,
  HandCoins,
  MapPin,
  ShoppingBag,
  Receipt,
  Wallet,
  Users,
  History,
  ListOrdered,
  Clock,
  Check,
  Navigation,
  List,
  ChevronDown,
  ChevronUp,
  MapIcon,
  CheckCircle2,
  Package,
  Banknote,
  X,
} from "lucide-react";

// Cliente genérico para ventas de contado: se crea una vez por ruta y no aparece en la lista de visitas.
const CLIENTE_CONTADO = "Cliente contado";

// Filtro por estado de los clientes de la ruta (barra fija arriba).
type FiltroEstado = "todas" | "pendientes" | "ventas" | "visitas";
const FILTROS: { key: FiltroEstado; label: string; icon: typeof List }[] = [
  { key: "todas", label: "Todas", icon: List },
  { key: "pendientes", label: "Pendientes por visitar", icon: Clock },
  { key: "ventas", label: "Ventas ya realizadas", icon: ShoppingBag },
  { key: "visitas", label: "Visitas ya realizadas", icon: CheckCircle2 },
];

export const Route = createFileRoute("/_authenticated/ruta")({
  head: () => ({
    meta: [
      { title: "Iniciar Ruta — Ruta Directo" },
      { name: "description", content: "Ventas y cobros por cliente en las rutas de Ruta Directo." },
      { property: "og:title", content: "Iniciar Ruta — Ruta Directo" },
      { property: "og:description", content: "Ventas y cobros por cliente en las rutas de Ruta Directo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RutaPage,
});

function todayRouteName(): string {
  const d = new Date().getDay();
  if (d === 3) return "Ruta Miércoles";
  if (d === 6) return "Ruta Sábado";
  return "";
}

export function RutaPage() {
  const { user, nombre } = useAuth();
  const { data: rutas } = useRutas();
  const [rutaId, setRutaId] = useState<string | "all">("all");
  const [search, setSearch] = useState("");
  const buscarClienteRef = useRef<HTMLInputElement | null>(null);
  const [saleClient, setSaleClient] = useState<any | null>(null);
  const [abonoClient, setAbonoClient] = useState<any | null>(null);
  const [histClient, setHistClient] = useState<any | null>(null);
  const [entregaPedidos, setEntregaPedidos] = useState<any[] | null>(null);
  const [entregaPedido, setEntregaPedido] = useState<any | null>(null);
  const [ordenMode, setOrdenMode] = useState(false);
  const [vista, setVista] = useState<"lista" | "mapa">("lista");
  const [filtro, setFiltro] = useState<FiltroEstado>("todas");
  const [orderList, setOrderList] = useState<any[] | null>(null);
  const [saving, setSaving] = useState(false);
  const invalidate = useInvalidate();
  const { isAdmin } = useAuth();
  const online = useOnline();
  const { data: cargas } = useCargasCamion();
  const { data: pendientesCamion } = usePendientesCamion();
  const [dispoOpen, setDispoOpen] = useState(false);
  const [contadoBusy, setContadoBusy] = useState(false);
  const [fichaAbierta, setFichaAbierta] = useState(false);
  useEffect(() => {
    let ultimo = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 8) setFichaAbierta(true);
      else if (y > ultimo + 4) setFichaAbierta(false);
      ultimo = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Solo rutas con camión cargado y en curso; finalizadas o cerradas desaparecen.
  const cargasEnRuta = (cargas ?? []).filter((c) => c.estado === "en_ruta" && (isAdmin || c.vendedor_id === user?.id));
  const rutasActivas = (rutas ?? []).filter((r) => cargasEnRuta.some((c) => c.ruta_id === r.id));
  const misCargas = cargasEnRuta.filter((c) => c.ruta_id === rutaId);
  // productos del camión con unidades libres (sin lo reservado ni lo vendido offline)
  const disponibilidad = misCargas[0]
    ? descontarPendientes(misCargas[0], pendientesCamion ?? [])
        .map((d) => ({ ...d, libre: disponibleCamion(d) }))
        .filter((d) => d.libre > 0)
    : [];
  useEffect(() => {
    if (!rutasActivas.length) return;
    if (!rutasActivas.some((r) => r.id === rutaId)) setRutaId(rutasActivas[0].id);
  }, [rutasActivas.map((r) => r.id).join(","), rutaId]);
  const queryClient = useQueryClient();

  const { data: clientes } = useClientes(rutaId === "all" ? undefined : rutaId);
  // orden aprendido de las visitas anteriores en esta ruta
  const { data: aprendido } = useOrdenAprendido(rutaId === "all" ? undefined : rutaId);

  // saldos por cliente
  const { data: solicitudesDev } = useSolicitudesDevolucion();
  const conDevolucion = useMemo(() => new Set((solicitudesDev ?? []).map((s) => s.cliente_id)), [solicitudesDev]);
  // clientes con pedidos por entregar (cualquier fecha)
  const { data: pedidosPend } = useQuery({
    queryKey: ["pedidos", "pendientes-ruta"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pedidos").select("cliente_id").not("estado", "in", "(entregado,anulado,cancelado)");
      if (error) throw error;
      return (data ?? []).map((p) => p.cliente_id).filter(Boolean) as string[];
    },
  });
  async function abrirEntrega(clienteId: string) {
    const { data, error } = await supabase
      .from("pedidos")
      .select(PEDIDO_ENTREGA_SELECT)
      .eq("cliente_id", clienteId)
      .not("estado", "in", "(entregado,anulado,cancelado)")
      .order("fecha_entrega");
    if (error) return toast.error(error.message);
    if (!data?.length) return toast.info("Este cliente ya no tiene pedidos pendientes");
    if (data.length === 1) setEntregaPedido(data[0]);
    else setEntregaPedidos(data);
  }
  const conPedido = useMemo(() => new Set(pedidosPend ?? []), [pedidosPend]);
  const { data: saldos } = useQuery({
    queryKey: ["saldos-map"],
    queryFn: async () => {
      const { data, error } = await supabase.from("creditos").select("cliente_id, saldo").gt("saldo", 0);
      if (error) throw error;
      const map: Record<string, number> = {};
      for (const c of data) if (c.cliente_id) map[c.cliente_id] = (map[c.cliente_id] ?? 0) + Number(c.saldo);
      return map;
    },
  });

  // clientes visitados hoy (ventas o abonos) — para sugerir el siguiente
  const { data: visitadosHoy } = useQuery({
    queryKey: ["visitados-hoy", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const [{ data: ventas }, { data: abonos }] = await Promise.all([
        supabase.from("ventas").select("cliente_id, fecha").gte("fecha", start.toISOString()),
        supabase.from("abonos").select("cliente_id, fecha").gte("fecha", start.toISOString()),
      ]);
      const ids: string[] = [];
      let lastTime = 0;
      let lastId = "";
      for (const v of [...(ventas ?? []), ...(abonos ?? [])]) {
        if (!v.cliente_id) continue;
        if (!ids.includes(v.cliente_id)) ids.push(v.cliente_id);
        const t = new Date(v.fecha as string).getTime();
        if (t > lastTime) {
          lastTime = t;
          lastId = v.cliente_id;
        }
      }
      // Devolvemos un arreglo (serializable) porque la caché se guarda en el
      // dispositivo para uso sin conexión; un Set se perdería al restaurarla.
      // orden real de las visitas de hoy (primera visita de cada cliente)
      const orden = [...(ventas ?? []), ...(abonos ?? [])]
        .filter((v) => !!v.cliente_id)
        .sort((a, b) => new Date(a.fecha as string).getTime() - new Date(b.fecha as string).getTime())
        .map((v) => v.cliente_id as string)
        .filter((id, i, arr) => arr.indexOf(id) === i);
      const ventaIds = Array.from(new Set((ventas ?? []).map((v) => v.cliente_id).filter(Boolean) as string[]));
      const abonoIds = Array.from(new Set((abonos ?? []).map((a) => a.cliente_id).filter(Boolean) as string[]));
      return { ids, lastId, orden, ventaIds, abonoIds };
    },
  });

  const visitadosSet = useMemo(
    () => new Set<string>(Array.isArray(visitadosHoy?.ids) ? visitadosHoy!.ids : []),
    [visitadosHoy],
  );

  // aprende el orden real: las visitas de hoy en esta ruta se guardan para la próxima vez
  const ordenVisitas = visitadosHoy?.orden;
  const ordenVisitasKey = (ordenVisitas ?? []).join(",");
  useEffect(() => {
    if (rutaId === "all" || !user || !clientes || !ordenVisitas?.length) return;
    const enRuta = new Set(clientes.map((c) => c.id as string));
    const items = ordenVisitas
      .filter((id) => enRuta.has(id))
      .map((cliente_id, i) => ({ cliente_id, posicion: i + 1 }));
    if (items.length) void guardarOrdenAprendido(rutaId, items, user.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ordenVisitasKey, rutaId, clientes?.length]);

  // resumen del día: de la carga en ruta seleccionada (no del usuario conectado),
  // así el vendedor y el administrador ven las mismas cifras reales de la ruta.
  const cargaIds = misCargas.map((c) => c.id);
  const vendedoresCarga = Array.from(new Set(misCargas.map((c) => c.vendedor_id).filter(Boolean))) as string[];
  const { data: resumen } = useQuery({
    queryKey: ["resumen-dia", user?.id, cargaIds.join(","), rutaId],
    enabled: !!user,
    queryFn: async () => {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const desde = start.toISOString();
      let qv = supabase.from("ventas").select("total, cliente_id, metodo_pago, medio_pago");
      qv = cargaIds.length ? qv.in("carga_id", cargaIds) : qv.eq("vendedor_id", user!.id).gte("fecha", desde);
      const cobradores = vendedoresCarga.length ? vendedoresCarga : [user!.id];
      // solo abonos de clientes de esta ruta (el abono pertenece a la ruta del cliente)
      let qa = supabase.from("abonos").select("monto, cliente_id, medio_pago").in("cobrador_id", cobradores).gte("fecha", desde);
      if (rutaId !== "all") qa = qa.eq("ruta_id", rutaId);
      const [{ data: ventas, error: ev }, { data: abonos, error: ea }, { data: gastos }] = await Promise.all([
        qv,
        qa,
        supabase.from("gastos").select("monto, ruta_id").gte("fecha", desde),
      ]);
      if (ev) throw ev;
      if (ea) throw ea;
      const totalVentas = (ventas ?? []).reduce((s, v) => s + Number(v.total), 0);
      const credito = (ventas ?? []).filter((v) => v.metodo_pago === "credito").reduce((s, v) => s + Number(v.total), 0);
      const contado = totalVentas - credito;
      const cobrado = contado + (abonos ?? []).reduce((s, a) => s + Number(a.monto), 0);
      const gastosTotal = (gastos ?? []).reduce((s, g) => s + Number(g.monto), 0);
      const visitados = new Set([...(ventas ?? []), ...(abonos ?? [])].map((v) => v.cliente_id).filter(Boolean)).size;
      let efectivo = 0, electronico = 0;
      for (const x of [...(ventas ?? []).filter((v) => v.metodo_pago === "contado").map((v) => ({ m: v.medio_pago, t: Number(v.total) })), ...(abonos ?? []).map((a) => ({ m: a.medio_pago, t: Number(a.monto) }))]) {
        const d = desglosarMedio(x.m, x.t); efectivo += d.efectivo; electronico += d.electronico;
      }
      const gastosRuta = (gastos ?? []).filter((g) => rutaId === "all" || g.ruta_id === rutaId).reduce((s, g) => s + Number(g.monto), 0);
      const efectivoNeto = efectivo - gastosRuta;
      return { totalVentas, credito, cobrado, gastosTotal, visitados, efectivo, electronico, efectivoNeto };
    },
  });

  const today = todayRouteName();

  // orden de entrega del cliente dentro de la ruta seleccionada
  // con historial: posición aprendida; sin historial: al final, respetando el orden manual anterior
  function ordenDe(c: any): number {
    const aprendida = aprendido?.[c.id];
    if (aprendida != null) return aprendida;
    const cr = (c.cliente_rutas ?? []).find((x: any) => x.ruta_id === rutaId) ?? (c.cliente_rutas ?? [])[0];
    return 100000 + (cr?.orden ?? 9999);
  }

  // lista ordenada por orden de entrega (cuando hay ruta) o por nombre
  const ordenados = useMemo(() => {
    const arr = (clientes ?? []).filter((c) => c.nombre !== CLIENTE_CONTADO);
    if (rutaId !== "all") arr.sort((a, b) => ordenDe(a) - ordenDe(b));
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientes, rutaId, aprendido]);

  const filtered = useMemo(
    () => ordenados.filter((c) => normalizarTexto(c.nombre).includes(normalizarTexto(search))),
    [ordenados, search],
  );

  // siguiente cliente sugerido: el primero (por orden) que no se ha visitado hoy
  const siguienteId = useMemo(() => {
    if (rutaId === "all") return "";
    const pendiente = ordenados.find((c) => !visitadosSet.has(c.id));
    return pendiente?.id ?? "";
  }, [ordenados, visitadosSet, rutaId]);

  // clientes con venta hoy (van a "Ventas ya realizadas"); los que solo tuvieron abono van a "Visitas ya realizadas"
  const ventasSet = new Set<string>(Array.isArray(visitadosHoy?.ventaIds) ? visitadosHoy!.ventaIds : []);
  // posición real en la ruta (se mantiene dentro de cada sección)
  const posicionDe = new globalThis.Map<string, number>(ordenados.map((c, i) => [c.id as string, i + 1] as [string, number]));
  const pendientes = filtered.filter((c) => !visitadosSet.has(c.id));
  const conVenta = filtered.filter((c) => ventasSet.has(c.id));
  const soloVisita = filtered.filter((c) => visitadosSet.has(c.id) && !ventasSet.has(c.id));
  const secciones = [
    { key: "pendientes", lista: pendientes },
    { key: "ventas", lista: conVenta },
    { key: "visitas", lista: soloVisita },
  ];
  // una sola lista: todos los clientes o solo los del estado elegido en la barra de filtro
  const listaVisible = filtro === "todas" ? filtered : (secciones.find((s) => s.key === filtro)?.lista ?? filtered);

  function onSaleDone() {
    invalidate(["saldos-map", "resumen-dia", "visitados-hoy", "ventas-cliente", "creditos-pendientes", "cargas_camion", "ventas-camion", "productos"]);
  }

  // Abre la venta rápida directamente con el cliente contado de la ruta (lo crea la primera vez).
  async function abrirVentaContado() {
    if (contadoBusy) return;
    if (rutaId === "all") return toast.error("Seleccione una ruta para vender de contado");
    if (!misCargas.length) return toast.error("No hay camión en ruta cargado para esta ruta");
    setContadoBusy(true);
    try {
      const { data: existente, error: errBusca } = await supabase
        .from("clientes")
        .select("id, nombre, ruta_id")
        .eq("nombre", CLIENTE_CONTADO)
        .eq("ruta_id", rutaId)
        .limit(1)
        .maybeSingle();
      if (errBusca) throw errBusca;
      let cliente = existente;
      if (!cliente) {
        const { data: nuevo, error: errNuevo } = await supabase
          .from("clientes")
          .insert({ nombre: CLIENTE_CONTADO, ruta_id: rutaId, activo: true })
          .select("id, nombre, ruta_id")
          .single();
        if (errNuevo || !nuevo) throw errNuevo ?? new Error("No se pudo crear el cliente contado");
        const { error: errRel } = await supabase.from("cliente_rutas").insert({ cliente_id: nuevo.id, ruta_id: rutaId });
        if (errRel) throw errRel;
        cliente = nuevo;
        await queryClient.invalidateQueries({ queryKey: ["clientes"] });
      }
      setSaleClient({ id: cliente.id, nombre: cliente.nombre, ruta_id: rutaId });
    } catch (e: any) {
      toast.error(e?.message ?? "No se pudo abrir la venta de contado");
    } finally {
      setContadoBusy(false);
    }
  }

  function onAbonoDone() {
    invalidate(["saldos-map", "resumen-dia", "visitados-hoy", "ventas-cliente", "abonos-cliente", "creditos-pendientes", "creditos-cliente", "creditos-cliente-detalle"]);
  }

  function startOrden() {
    setOrderList([...ordenados]);
    setOrdenMode(true);
  }

  // el arrastre solo reordena los pendientes; los ya atendidos conservan su lugar
  function moveItem(id: string, posicion: number) {
    setOrderList((prev) => {
      if (!prev) return prev;
      const pend = prev.filter((c) => !visitadosSet.has(c.id));
      const movidos = moverAPosicion(pend, id, posicion);
      let k = 0;
      return prev.map((c) => (visitadosSet.has(c.id) ? c : movidos[k++]));
    });
  }

  async function saveOrden() {
    if (!orderList) return;
    setSaving(true);
    try {
      const items = orderList
        .map((c, i) => {
          const cr = (c.cliente_rutas ?? []).find((x: any) => x.ruta_id === rutaId) ?? (c.cliente_rutas ?? [])[0];
          return cr?.id ? { id: cr.id, orden: i + 1 } : null;
        })
        .filter(Boolean) as { id: string; orden: number }[];
      await guardarOrdenRuta(items);
      // el orden manual también queda como nuevo aprendizaje
      if (user && rutaId !== "all") {
        const aprendidoItems = orderList.map((c, i) => ({ cliente_id: c.id as string, posicion: i + 1 }));
        guardarOrdenAprendido(rutaId, aprendidoItems, user.id);
        queryClient.setQueryData<Record<string, number>>(
          ["orden-aprendido", rutaId],
          Object.fromEntries(aprendidoItems.map((i) => [i.cliente_id, i.posicion])),
        );
      }
      const posiciones = new globalThis.Map(items.map((item) => [item.id, item.orden]));
      queryClient.setQueriesData<any[]>({ queryKey: ["clientes"] }, (prev) => prev?.map((cliente) => ({
        ...cliente,
        cliente_rutas: (cliente.cliente_rutas ?? []).map((cr: any) => ({ ...cr, orden: posiciones.get(cr.id) ?? cr.orden })),
      })));
      toast.success("Orden de entrega guardado");
      setOrdenMode(false);
      setOrderList(null);
      invalidate(["clientes"]);
    } catch (e: any) {
      toast.error(e.message ?? "No se pudo guardar el orden");
    } finally {
      setSaving(false);
    }
  }

  if (cargas && !rutasActivas.length) {
    return (
      <div>
        <PageHeader title="Iniciar Ruta" subtitle={`Vendedor: ${nombre}`} />
        <div className="flex flex-col items-center justify-center gap-3 p-10 py-24 text-center">
          <Package className="h-16 w-16 text-muted-foreground" />
          <p className="text-3xl font-bold">No hay rutas pendientes</p>
          <p className="max-w-md text-muted-foreground">Para iniciar una ruta debe existir un camión cargado. Las rutas finalizadas pasan a Liquidación de ruta.</p>
          <div className="flex gap-2"><Button asChild><Link to="/carga-camion">Ir a Carga de camión</Link></Button><Button variant="outline" asChild><Link to="/liquidacion-ruta">Liquidación de ruta</Link></Button></div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Iniciar Ruta" subtitle={today ? `Hoy: ${today}` : `Vendedor: ${nombre}`} />

      <div className="space-y-4 p-4 md:p-6">
        {/* bloque fijo: barra compacta con buscador; la ficha completa se despliega encima de la lista */}
        <div className="sticky top-0 z-20 -mx-4 bg-background/90 px-4 pb-2 pt-3 shadow-md backdrop-blur-md md:-mx-6 md:px-6 md:pt-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={fichaAbierta ? "Ocultar ficha" : "Mostrar ficha"}
            aria-expanded={fichaAbierta}
            onClick={() => setFichaAbierta((v) => !v)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md border bg-card hover:bg-muted"
          >
            {fichaAbierta ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
          {vista === "lista" && !ordenMode ? (
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input ref={buscarClienteRef} placeholder="Buscar cliente…" className="h-11 pl-9 pr-10 text-base" value={search} onChange={(e) => setSearch(e.target.value)} />
              {search && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda"
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                  onClick={() => { setSearch(""); buscarClienteRef.current?.focus(); }}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex-1" />
          )}
        </div>
        {fichaAbierta && (
        <div className="absolute inset-x-0 top-full z-30 max-h-[75dvh] space-y-4 overflow-y-auto overscroll-contain border-b bg-background px-4 pb-4 pt-3 shadow-xl md:px-6">
        {misCargas.map((c) => <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-primary bg-primary/10 p-3"><div className="flex items-center gap-3"><span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" /><span className="relative inline-flex h-3 w-3 rounded-full bg-primary" /></span><div><p className="font-bold">En ruta · {c.rutas?.nombre}</p><p className="text-xs text-muted-foreground">{c.vehiculo || "Camión"} · Carga del {c.fecha}</p></div></div><FinalizarRutaButton carga={c} disabled={!online} /></div>)}
        {/* resumen */}
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-8">
          <StatCard icon={ShoppingBag} label="Ventas hoy" value={formatCRC(resumen?.totalVentas ?? 0)} resumen="todas" ruta={rutaId === "all" ? undefined : rutaId} />
          <StatCard icon={Wallet} label="Cobrado hoy" value={formatCRC(resumen?.cobrado ?? 0)} tone="accent" />
          <StatCard icon={Wallet} label="Cobrado en efectivo" value={formatCRC(resumen?.efectivo ?? 0)} tone="accent" resumen="efectivo" ruta={rutaId === "all" ? undefined : rutaId} />
          <StatCard icon={Wallet} label="Total en efectivo" value={formatCRC(resumen?.efectivoNeto ?? 0)} tone={(resumen?.efectivoNeto ?? 0) < 0 ? "destructive" : "accent"} />
          <StatCard icon={Wallet} label="Cobrado SINPE / transferencia" value={formatCRC(resumen?.electronico ?? 0)} tone="accent" resumen="sinpe" ruta={rutaId === "all" ? undefined : rutaId} />
          <StatCard icon={HandCoins} label="Crédito hoy" value={formatCRC(resumen?.credito ?? 0)} tone="warning" resumen="credito" ruta={rutaId === "all" ? undefined : rutaId} />
          <StatCard icon={Receipt} label="Gastos hoy" value={formatCRC(resumen?.gastosTotal ?? 0)} tone="destructive" />
          <StatCard icon={Users} label="Clientes visitados" value={String(resumen?.visitados ?? 0)} />
        </div>

        {/* route tabs */}
        <div className="flex flex-wrap gap-2">
          {rutasActivas.map((r) => (
            <Button
              key={r.id}
              variant={rutaId === r.id ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setRutaId(r.id);
                setOrdenMode(false);
                setOrderList(null);
              }}
            >
              {r.nombre}
            </Button>
          ))}
          <div className="ml-auto flex items-center gap-1 rounded-lg border p-1">
            <Button
              size="sm"
              variant={vista === "lista" ? "default" : "ghost"}
              className="h-7 px-2.5 text-xs"
              onClick={() => setVista("lista")}
            >
              <List className="mr-1 h-3.5 w-3.5" /> Lista
            </Button>
            <Button
              size="sm"
              variant={vista === "mapa" ? "default" : "ghost"}
              className="h-7 px-2.5 text-xs"
              onClick={() => setVista("mapa")}
            >
              <MapIcon className="mr-1 h-3.5 w-3.5" /> Mapa
            </Button>
          </div>
        </div>

        </div>
        )}
        <div className="mt-2 space-y-2">
        {/* control de orden de entrega (solo en una ruta) */}
        {vista === "lista" && rutaId !== "all" && (
          <div className="flex flex-wrap items-center gap-2">
            {!ordenMode ? (
              <Button variant="outline" size="sm" className="gap-1.5" onClick={startOrden}>
                <ListOrdered className="h-4 w-4" /> Ordenar entrega
              </Button>
            ) : (
              <>
                <Button size="sm" className="gap-1.5" disabled={saving} onClick={saveOrden}>
                  <Check className="h-4 w-4" /> Guardar orden
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  onClick={() => {
                    setOrdenMode(false);
                    setOrderList(null);
                  }}
                >
                  Cancelar
                </Button>
              </>
            )}
            {!ordenMode && misCargas.length > 0 && (
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setDispoOpen(true)}>
                <Package className="h-4 w-4" /> Disponibilidad de productos
              </Button>
            )}
            {!ordenMode && rutaId !== "all" && misCargas.length > 0 && (
              <Button variant="secondary" size="sm" className="gap-1.5" disabled={contadoBusy} onClick={abrirVentaContado}>
                <Banknote className="h-4 w-4" /> Cliente contado
              </Button>
            )}
          </div>
        )}

        {/* siguiente cliente sugerido */}
        {vista === "lista" && !ordenMode && rutaId !== "all" && siguienteId && (
          <div className="flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/5 px-2 py-1 text-xs">
            <Navigation className="h-3 w-3 shrink-0 text-primary" />
            <span className="shrink-0 font-medium">Siguiente:</span>
            <span className="truncate font-bold">{ordenados.find((c) => c.id === siguienteId)?.nombre}</span>
          </div>
        )}

        {/* barra de filtro por estado */}
        {vista === "lista" && !ordenMode && (
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="group" aria-label="Filtrar clientes por estado">
            {FILTROS.map((f) => (
              <Button
                key={f.key}
                size="sm"
                variant={filtro === f.key ? "default" : "outline"}
                className="h-auto min-h-11 gap-1.5 whitespace-normal px-2 py-1.5 text-left text-xs leading-tight sm:min-h-8"
                aria-pressed={filtro === f.key}
                onClick={() => setFiltro(f.key)}
              >
                <f.icon className="h-3.5 w-3.5 shrink-0" />
                <span>{f.label}</span>
              </Button>
            ))}
          </div>
        )}
        </div>
        </div>

        {/* modo ordenar */}
        {vista === "lista" && ordenMode && orderList && (
          <OrdenRuta clientes={orderList.filter((c) => !visitadosSet.has(c.id))} disabled={saving} onMove={moveItem} />
        )}

        {!ordenMode && vista === "lista" && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="grid gap-1.5">
                {listaVisible.map((c) => {
                  const idx = (posicionDe.get(c.id) ?? 1) - 1;
                  const saldo = saldos?.[c.id] ?? 0;
              const visitado = visitadosSet.has(c.id);
              const esSiguiente = c.id === siguienteId;
              const rutasDe = Array.from(
                new Set(
                  ((c.cliente_rutas ?? []) as any[])
                    .map((cr) => cr.rutas?.nombre as string | undefined)
                    .filter((n): n is string => !!n),
                ),
              );
              return (
                <Card
                  key={c.id}
                  className={cn(
                    "p-1.5",
                    esSiguiente && "border-primary ring-1 ring-primary",
                    visitado && !conPedido.has(c.id) && "opacity-60",
                    conPedido.has(c.id) && "pedido-parpadeo border-2",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
                    {rutaId !== "all" && (
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                        {idx + 1}
                      </span>
                    )}
                    <div className="min-w-[10rem] flex-1">
                      <p className="flex items-center gap-1 text-sm font-semibold leading-tight">
                        {esSiguiente && <Navigation className="h-3 w-3 shrink-0 text-primary" />}
                        <span className="truncate">{c.nombre}</span>
                        {visitado && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-accent" />}
                        {conPedido.has(c.id) && (
                          <span className="shrink-0 rounded bg-[hsl(28_95%_55%)]/20 px-1 text-[10px] font-bold text-[hsl(28_95%_55%)]">📦 Pedido</span>
                        )}
                        {conDevolucion.has(c.id) && (
                          <span title="Tiene solicitud de devolución pendiente" className="shrink-0 rounded bg-warning/20 px-1 text-[10px] font-bold text-warning">↩️ Devolución</span>
                        )}
                      </p>
                      <p className="flex items-center gap-1 overflow-hidden text-[11px] leading-tight text-muted-foreground">
                        <MapPin className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{c.distrito || c.direccion || "Sin dirección"}</span>
                        {saldo > 0 && (
                          <span className="shrink-0 rounded bg-destructive/15 px-1 text-[10px] font-bold text-destructive">
                            {formatCRC(saldo)}
                          </span>
                        )}
                        {rutasDe.length > 0 && (
                          <span className="hidden truncate font-medium sm:inline">
                            · {rutasDe.map((n) => n.replace("Ruta ", "")).join(" · ")}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:shrink-0">
                      {conPedido.has(c.id) && (
                        <Button size="sm" variant="secondary" className="h-11 flex-1 gap-1 border border-[hsl(28_95%_55%)] px-3 text-xs text-[hsl(28_95%_55%)] sm:h-7 sm:flex-none sm:px-2 sm:text-[11px]" onClick={() => abrirEntrega(c.id)} title="Entregar pedido">
                          <Package className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> <span>Entregar</span>
                        </Button>
                      )}
                      <Button size="sm" className="h-11 flex-1 gap-1 px-3 text-xs sm:h-7 sm:flex-none sm:px-2 sm:text-[11px]" onClick={() => setSaleClient({ ...c, ruta_id: rutaId === "all" ? c.ruta_id : rutaId })} title="Vender">
                        <Zap className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> <span>Vender</span>
                      </Button>
                      <Button
                        size="sm"
                        variant={saldo > 0 ? "secondary" : "outline"}
                        className={cn("h-11 flex-1 gap-1 px-3 text-xs sm:h-7 sm:flex-none sm:px-2 sm:text-[11px]", saldo === 0 && "opacity-50")}
                        disabled={saldo === 0}
                        onClick={() => setAbonoClient(c)}
                        title="Abonar"
                      >
                        <HandCoins className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> <span>Abonar</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-11 flex-1 gap-1 px-3 text-xs sm:h-7 sm:flex-none sm:px-2 sm:text-[11px]"
                        onClick={() => setHistClient(c)}
                        title="Historial"
                      >
                        <History className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> <span>Historial</span>
                      </Button>
                    </div>
                  </div>
                </Card>
              );
                })}
              </div>
            </div>
            {listaVisible.length === 0 && (
              <p className="py-10 text-center text-sm text-muted-foreground">No hay clientes en esta ruta.</p>
            )}
          </div>
        )}
      </div>

      {entregaPedido && (
        <EntregarPedido
          pedido={entregaPedido}
          vendedorId={user?.id ?? ""}
          onClose={() => {
            setEntregaPedido(null);
            invalidate(["pedidos", "visitados-hoy", "saldos-map"]);
          }}
        />
      )}
      {entregaPedidos && (
        <Dialog open onOpenChange={(v) => !v && setEntregaPedidos(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>¿Qué pedido desea entregar?</DialogTitle></DialogHeader>
            <div className="space-y-2">
              {entregaPedidos.map((p) => (
                <Button key={p.id} variant="outline" className="h-auto w-full justify-between py-2" onClick={() => { setEntregaPedidos(null); setEntregaPedido(p); }}>
                  <span>Entrega {p.fecha_entrega} · {p.pedidos_detalle?.length ?? 0} productos</span>
                  <span className="font-bold">{formatCRC(Number(p.total))}</span>
                </Button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}

      <Dialog open={dispoOpen} onOpenChange={setDispoOpen}>
        <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Disponibilidad de productos</DialogTitle></DialogHeader>
          {disponibilidad.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No hay productos con unidades disponibles.</p>
          ) : (
            <div className="divide-y">
              {disponibilidad.map((d) => (
                <div key={d.producto_id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 break-words font-medium">{d.nombre_producto}</span>
                  <span className="shrink-0 font-bold">{Math.round(d.libre * 1000) / 1000}</span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {vista === "mapa" && <MapaRutas rutaInicial={rutaId === "all" ? "todas" : rutaId} />}

      <QuickSale cliente={saleClient} open={!!saleClient} onClose={() => setSaleClient(null)} onDone={onSaleDone} />
      <AbonoDialog cliente={abonoClient} open={!!abonoClient} onClose={() => setAbonoClient(null)} onDone={onAbonoDone} />
      <HistorialCliente cliente={histClient} open={!!histClient} onClose={() => setHistClient(null)} />
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone = "primary",
  resumen,
  ruta,
}: {
  icon: typeof ShoppingBag;
  label: string;
  value: string;
  tone?: "primary" | "accent" | "warning" | "destructive";
  /** Si viene, el indicador abre el resumen filtrado por ese método. */
  resumen?: MetodoResumen;
  ruta?: string;
}) {
  const toneClass =
    tone === "accent" ? "bg-accent/15 text-accent" : tone === "warning" ? "bg-warning/20 text-warning" : tone === "destructive" ? "bg-destructive/15 text-destructive" : "bg-primary/15 text-primary";
  const tarjeta = (
    <Card className={cn("h-full p-3", resumen && "transition-colors hover:border-primary")}>
      <div className={cn("mb-2 grid h-9 w-9 place-items-center rounded-lg", toneClass)}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="truncate text-lg font-black">{value}</p>
    </Card>
  );
  if (!resumen) return tarjeta;
  return (
    <Link
      to="/resumen-ruta"
      search={{ metodo: resumen, ruta }}
      className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`Ver resumen: ${label}`}
    >
      {tarjeta}
    </Link>
  );
}
