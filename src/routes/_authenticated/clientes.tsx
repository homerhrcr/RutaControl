import { PreciosEspecialesCliente } from "@/components/PreciosEspecialesCliente";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { normalizarTexto } from "@/lib/texto-busqueda";
import { supabase } from "@/integrations/supabase/client";
import { OpcionSelect } from "@/components/OpcionSelect";
import { formatDate } from "@/lib/format";
import { useClientes, useRutas, useInvalidate, eliminarCliente } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Plus, Search, MapPin, Phone, MessageCircle, History, Trash2, ShoppingCart, CreditCard } from "lucide-react";
import { esClienteContado } from "@/lib/cliente-contado";
import { VenderClienteDialog } from "@/components/VenderClienteDialog";
import { HistorialCliente } from "@/components/HistorialCliente";
import { SaldoHistoricoDialog } from "@/components/SaldoHistoricoDialog";
import { ClienteUbicacion } from "@/components/ClienteUbicacion";
import { leerCoordenadas } from "@/lib/coordenadas";
import { DireccionCliente } from "@/components/DireccionCliente";
import { normalizarDireccion, errorDireccion } from "@/lib/division-territorial";
import { TelegramCliente } from "@/components/TelegramCliente";
import { useListasPrecios } from "@/lib/listas-precios";


export const Route = createFileRoute("/_authenticated/clientes")({
  validateSearch: (s: Record<string, unknown>): { cliente?: string; venta?: string } => ({
    cliente: typeof s.cliente === "string" ? s.cliente : undefined,
    venta: typeof s.venta === "string" ? s.venta : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Clientes — Ruta Directo" },
      { name: "description", content: "Clientes y su historial comercial en Ruta Directo." },
      { property: "og:title", content: "Clientes — Ruta Directo" },
      { property: "og:description", content: "Clientes y su historial comercial en Ruta Directo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ClientesPage,
});

const empty = {
  nombre: "",
  telefono: "",
  direccion: "",
  distrito: "",
  canton: "",
  provincia: "",
  referencia: "",
  tipo_identificacion: "",
  identificacion: "",
  correo_fe: "",
  lista_precio_id: "",
  ruta_ids: [] as string[],
  latitud: "",
  longitud: "",
};

function ClientesPage() {
  const { isAdmin } = useAuth();
  const { data: clientes } = useClientes();
  const { data: rutas } = useRutas();
  const { data: listas = [] } = useListasPrecios();
  const invalidate = useInvalidate();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [creacion, setCreacion] = useState<{ por: string | null; fecha: string | null } | null>(null);
  const [histCliente, setHistCliente] = useState<{ id: string; nombre: string } | null>(null);
  const [venderCliente, setVenderCliente] = useState<{ id: string; nombre: string } | null>(null);
  const busqueda = Route.useSearch();
  const navegar = Route.useNavigate();
  const [ventaAbrir, setVentaAbrir] = useState<string | undefined>();
  useEffect(() => {
    if (!busqueda.cliente || !clientes) return;
    const c = (clientes as any[]).find((x) => x.id === busqueda.cliente);
    if (c) { setHistCliente({ id: c.id, nombre: c.nombre }); setVentaAbrir(busqueda.venta); }
    navegar({ search: {}, replace: true });
  }, [busqueda.cliente, busqueda.venta, clientes]);
  const [delCliente, setDelCliente] = useState<{ id: string; nombre: string } | null>(null);
  const [saldoCliente, setSaldoCliente] = useState<{ id: string; nombre: string; rutaIds: string[] } | null>(null);
  const [borrarCreditos, setBorrarCreditos] = useState<{ id: string; nombre: string } | null>(null);
  const [borrandoCreditos, setBorrandoCreditos] = useState(false);

  // Borra todos los créditos del cliente de contado. Las ventas a crédito se anulan con el mismo proceso de eliminar factura.
  async function confirmarBorrarCreditos() {
    if (!borrarCreditos) return;
    setBorrandoCreditos(true);
    try {
      const { data: creditos, error } = await supabase.from("creditos").select("id, venta_id").eq("cliente_id", borrarCreditos.id);
      if (error) throw error;
      const motivo = "Cliente de contado: sin crédito";
      const ventas = Array.from(new Set((creditos ?? []).map((c) => c.venta_id).filter((v): v is string => !!v)));
      const sueltos = (creditos ?? []).filter((c) => !c.venta_id);
      for (const ventaId of ventas) {
        const { error: errVenta } = await supabase.rpc("eliminar_factura", { p_venta: ventaId, p_motivo: motivo });
        if (errVenta) throw errVenta;
      }
      for (const c of sueltos) {
        const { error: errCredito } = await supabase.rpc("admin_eliminar_credito", { p_id: c.id, p_motivo: motivo });
        if (errCredito) throw errCredito;
      }
      toast.success(`Créditos eliminados: ${ventas.length + sueltos.length}`);
    } catch (e: any) {
      toast.error(e?.message ?? "No se pudieron eliminar los créditos");
    } finally {
      setBorrandoCreditos(false);
      setBorrarCreditos(null);
      invalidate(["ventas", "creditos", "creditos-cliente", "creditos-cliente-detalle", "creditos-pendientes", "cobranza", "dashboard"]);
    }
  }

  async function confirmarEliminar() {
    if (!delCliente) return;
    try {
      await eliminarCliente(delCliente.id);
      toast.success("Cliente eliminado");
      invalidate(["clientes"]);
    } catch (e: any) {
      toast.error(e?.message ?? "Error al eliminar");
    } finally {
      setDelCliente(null);
    }
  }


  const filtered = useMemo(
    () => (clientes ?? []).filter((c) => normalizarTexto(c.nombre).includes(normalizarTexto(search))),
    [clientes, search],
  );

  function openNew() {
    setForm(empty);
    setEditId(null);
    setOpen(true);
  }
  function openEdit(c: any) {
    setForm({
      nombre: c.nombre ?? "",
      telefono: c.telefono ?? "",
      direccion: c.direccion ?? "",
      ...normalizarDireccion({ distrito: c.distrito ?? "", canton: c.canton ?? "", provincia: c.provincia ?? "" }),
      referencia: c.referencia ?? "",
      tipo_identificacion: c.tipo_identificacion ?? "",
      identificacion: c.identificacion ?? "",
      correo_fe: c.correo_fe ?? "",
      lista_precio_id: c.lista_precio_id ?? "",
      ruta_ids: (c.cliente_rutas ?? []).map((cr: any) => cr.ruta_id),
      latitud: c.latitud != null ? String(c.latitud) : "",
      longitud: c.longitud != null ? String(c.longitud) : "",
    });
    setCreacion({ por: c.creado_por_nombre ?? null, fecha: c.created_at ?? null });
    setEditId(c.id);
    setOpen(true);
  }

  async function save() {
    if (!form.nombre.trim()) return toast.error("El nombre es obligatorio");
    const errorTerritorial = errorDireccion(form);
    if (errorTerritorial) return toast.error(errorTerritorial);
    let ubicacion;
    try { ubicacion = leerCoordenadas(form.latitud, form.longitud); }
    catch (e) { return toast.error(e instanceof Error ? e.message : "Coordenadas inválidas"); }
    setBusy(true);
    const { ruta_ids, ...rest } = form;
    const payload = { ...rest, lista_precio_id: rest.lista_precio_id || null, latitud: ubicacion?.lat ?? null, longitud: ubicacion?.lng ?? null, ruta_id: ruta_ids[0] ?? null, tipo_identificacion: rest.tipo_identificacion || null, identificacion: rest.identificacion || null, correo_fe: rest.correo_fe || null };

    let clienteId = editId;
    if (editId) {
      const { error } = await supabase.from("clientes").update(payload).eq("id", editId);
      if (error) {
        setBusy(false);
        return toast.error(error.message);
      }
    } else {
      const { data, error } = await supabase.from("clientes").insert(payload).select("id").single();
      if (error || !data) {
        setBusy(false);
        return toast.error(error?.message ?? "Error al guardar");
      }
      clienteId = data.id;
    }

    // Sincronizar rutas del cliente
    if (!clienteId) { setBusy(false); return; }
    await supabase.from("cliente_rutas").delete().eq("cliente_id", clienteId);
    if (ruta_ids.length) {
      const { error: relErr } = await supabase
        .from("cliente_rutas")
        .insert(ruta_ids.map((ruta_id) => ({ cliente_id: clienteId, ruta_id })));
      if (relErr) {
        setBusy(false);
        return toast.error(relErr.message);
      }
    }

    setBusy(false);
    toast.success(editId ? "Cliente actualizado" : "Cliente registrado");
    invalidate(["clientes", "cliente"]);
    setOpen(false);
  }

  return (
    <div>
      <PageHeader
        title="Clientes"
        subtitle={`${clientes?.length ?? 0} registrados`}
        action={
          <Button onClick={openNew} className="gap-1.5">
            <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Nuevo</span>
          </Button>
        }
      />
      <div className="space-y-4 p-4 md:p-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar cliente…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <div className="grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => (
            <Card key={c.id} className="px-2.5 py-1.5">
              <div className="flex items-center justify-between gap-2">
                <button onClick={() => openEdit(c)} className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-semibold leading-tight">{c.nombre}</p>
                  <p className="flex items-center gap-1 truncate text-[11px] leading-tight text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{c.distrito || c.direccion || "—"}</span>
                    {c.lista_precio_id && <span className="truncate text-primary">· {listas.find((l) => l.id === c.lista_precio_id)?.nombre}</span>}
                    {((c as any).cliente_rutas ?? []).map((cr: any) => (
                      <Badge key={cr.ruta_id} variant="secondary" className="h-4 shrink-0 px-1 text-[9px]">
                        {cr.rutas?.nombre}
                      </Badge>
                    ))}
                  </p>
                </button>
                <button
                  onClick={() => setVenderCliente({ id: c.id, nombre: c.nombre })}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg bg-primary px-2 text-xs font-semibold text-primary-foreground"
                  title="Vender a este cliente"
                >
                  <ShoppingCart className="h-3.5 w-3.5" /> Vender
                </button>
                <div className="flex shrink-0 items-center gap-1 [&_button]:h-7 [&_button]:w-7 [&_a]:h-7 [&_a]:w-7">
                  <button
                    onClick={() => setHistCliente({ id: c.id, nombre: c.nombre })}
                    className="grid h-7 w-7 place-items-center rounded-lg bg-muted text-foreground"
                    title="Historial de compras"
                  >
                    <History className="h-3.5 w-3.5" />
                  </button>
                  <TelegramCliente clienteId={c.id} nombre={c.nombre} iconOnly />
                  {c.latitud != null && c.longitud != null && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${c.latitud},${c.longitud}`}
                      target="_blank"
                      rel="noreferrer"
                      className="grid h-7 w-7 place-items-center rounded-lg bg-primary/15 text-primary"
                      title="Ver en mapa"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {isAdmin && esClienteContado(c.nombre) && (
                    <button
                      onClick={() => setBorrarCreditos({ id: c.id, nombre: c.nombre })}
                      className="grid h-7 w-7 place-items-center rounded-lg bg-destructive/15 text-destructive"
                      title="Eliminar créditos de este cliente"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      onClick={() => setDelCliente({ id: c.id, nombre: c.nombre })}
                      className="grid h-7 w-7 place-items-center rounded-lg bg-destructive/15 text-destructive"
                      title="Eliminar cliente"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
        {filtered.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Sin clientes.</p>}
      </div>

      <VenderClienteDialog cliente={venderCliente} open={!!venderCliente} onOpenChange={(o) => { if (!o) setVenderCliente(null); }} />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Editar cliente" : "Nuevo cliente"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {editId && (
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setHistCliente({ id: editId, nombre: form.nombre })}>
                  <History className="h-4 w-4" /> Histórico
                </Button>
                {isAdmin && (
                  <Button
                    type="button" variant="outline" size="sm" className="gap-1.5"
                    disabled={!form.ruta_ids.length}
                    title={form.ruta_ids.length ? "Registrar deuda anterior" : "Asigne una ruta al cliente primero"}
                    onClick={() => setSaldoCliente({ id: editId, nombre: form.nombre, rutaIds: form.ruta_ids })}
                  >
                    <Plus className="h-4 w-4" /> Saldo histórico
                  </Button>
                )}
              </div>
            )}
            {editId && creacion && (
              <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground" data-testid="cliente-creador">
                Creado por <span className="font-semibold text-foreground">{creacion.por ?? "Sin registro"}</span>
                {creacion.fecha && ` · ${formatDate(creacion.fecha)}`}
              </p>
            )}
            <Field label="Nombre completo">
              <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </Field>
            <Field label="Teléfono">
              <Input value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
            </Field>
            <Field label="Lista de precios del cliente (manda sobre la de la ruta)">
              <select aria-label="Clasificación / lista de precios" className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={form.lista_precio_id} onChange={(e) => setForm({ ...form, lista_precio_id: e.target.value })}>
                <option value="">Sin lista propia (usa la de la ruta)</option>
                {listas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
              </select>
            </Field>
            {editId ? <PreciosEspecialesCliente clienteId={editId} /> : <p className="text-xs text-muted-foreground">Guarde el cliente para registrar precios especiales.</p>}
            <div className="grid grid-cols-2 gap-3">
              <OpcionSelect catalogo="tipo_identificacion" label="Tipo de cédula" vacio="Sin cédula" ariaLabel="Tipo de cédula" value={form.tipo_identificacion} onChange={(v) => setForm({ ...form, tipo_identificacion: v })} />
              <Field label="Cédula">
                <Input value={form.identificacion} onChange={(e) => setForm({ ...form, identificacion: e.target.value.replace(/\D/g, "") })} />
              </Field>
            </div>
            <Field label="Correo para factura electrónica">
              <Input type="email" value={form.correo_fe} onChange={(e) => setForm({ ...form, correo_fe: e.target.value })} />
            </Field>
            <Field label="Dirección exacta">
              <Input value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
            </Field>
            <DireccionCliente value={form} onChange={(direccion) => setForm((f) => ({ ...f, ...direccion }))} />
            <Field label="Referencia">
              <Input value={form.referencia} onChange={(e) => setForm({ ...form, referencia: e.target.value })} />
            </Field>
            <Field label="Rutas (puede seleccionar varias)">
              <div className="flex flex-wrap gap-2">
                {rutas?.filter((r) => r.activo || form.ruta_ids.includes(r.id)).map((r) => {
                  const active = form.ruta_ids.includes(r.id);
                  return (
                    <Button
                      key={r.id}
                      type="button"
                      size="sm"
                      variant={active ? "default" : "outline"}
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          ruta_ids: active
                            ? f.ruta_ids.filter((id) => id !== r.id)
                            : [...f.ruta_ids, r.id],
                        }))
                      }
                    >
                      {r.nombre}
                    </Button>
                  );
                })}
                {!rutas?.length && (
                  <p className="text-xs text-muted-foreground">No hay rutas creadas.</p>
                )}
              </div>
            </Field>
            <ClienteUbicacion latitud={form.latitud} longitud={form.longitud} onChange={(latitud, longitud) => setForm((f) => ({ ...f, latitud, longitud }))} />
            <Button className="w-full" size="lg" disabled={busy} onClick={save}>
              {busy ? "Guardando…" : "Guardar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <HistorialCliente
        cliente={histCliente}
        open={!!histCliente}
        ventaInicial={ventaAbrir}
        onClose={() => { setHistCliente(null); setVentaAbrir(undefined); }}
      />

      <SaldoHistoricoDialog
        open={!!saldoCliente}
        clienteInicial={saldoCliente}
        rutaId={saldoCliente?.rutaIds[0] ?? ""}
        rutaNombre=""
        rutasOpciones={(rutas ?? []).filter((r) => saldoCliente?.rutaIds.includes(r.id)).map((r) => ({ id: r.id, nombre: r.nombre }))}
        onClose={() => setSaldoCliente(null)}
        onDone={() => invalidate(["clientes", "creditos-cliente", "creditos-cliente-detalle", "creditos-pendientes", "cobranza"])}
      />

      <AlertDialog open={!!borrarCreditos} onOpenChange={(o) => !o && !borrandoCreditos && setBorrarCreditos(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar los créditos de este cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminarán todos los créditos de <strong>{borrarCreditos?.nombre}</strong>. Las ventas a crédito se anularán y no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={borrandoCreditos}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={borrandoCreditos}
              onClick={confirmarBorrarCreditos}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {borrandoCreditos ? "Eliminando…" : "Eliminar créditos"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!delCliente} onOpenChange={(o) => !o && setDelCliente(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará a <strong>{delCliente?.nombre}</strong>. Esta acción no se
              puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarEliminar}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
