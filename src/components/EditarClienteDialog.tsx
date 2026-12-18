import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCliente, useInvalidate } from "@/lib/data";
import { DireccionCliente } from "@/components/DireccionCliente";
import { OpcionSelect } from "@/components/OpcionSelect";
import { normalizarDireccion, errorDireccion } from "@/lib/division-territorial";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

type Form = {
  nombre: string;
  telefono: string;
  direccion: string;
  provincia: string;
  canton: string;
  distrito: string;
  referencia: string;
  tipo_identificacion: string;
  identificacion: string;
  correo_fe: string;
};

const vacio: Form = {
  nombre: "",
  telefono: "",
  direccion: "",
  provincia: "",
  canton: "",
  distrito: "",
  referencia: "",
  tipo_identificacion: "",
  identificacion: "",
  correo_fe: "",
};

function txt(v: unknown): string {
  return v == null ? "" : String(v);
}

function Campo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

/**
 * Edición de los datos generales del cliente desde cualquier pantalla de venta o cobro.
 * Se abre encima de la venta/abono: al guardar se cierra solo este diálogo y el trámite sigue igual.
 */
export function EditarClienteDialog({
  clienteId,
  open,
  onClose,
  onSaved,
}: {
  clienteId: string | null;
  open: boolean;
  onClose: () => void;
  onSaved?: (datos: { id: string; nombre: string }) => void;
}) {
  const invalidate = useInvalidate();
  const { data } = useCliente(clienteId ?? undefined);
  const [form, setForm] = useState<Form>(vacio);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !data) return;
    const c = data as Record<string, unknown>;
    setForm({
      nombre: txt(c.nombre),
      telefono: txt(c.telefono),
      direccion: txt(c.direccion),
      ...normalizarDireccion({ distrito: txt(c.distrito), canton: txt(c.canton), provincia: txt(c.provincia) }),
      referencia: txt(c.referencia),
      tipo_identificacion: txt(c.tipo_identificacion),
      identificacion: txt(c.identificacion),
      correo_fe: txt(c.correo_fe),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, data?.id]);

  async function guardar() {
    if (!clienteId) return;
    const nombre = form.nombre.trim();
    if (!nombre) return toast.error("El nombre es obligatorio");
    const errorTerritorial = errorDireccion(form);
    if (errorTerritorial) return toast.error(errorTerritorial);
    setBusy(true);
    const { error } = await supabase
      .from("clientes")
      .update({
        nombre,
        telefono: form.telefono.trim(),
        direccion: form.direccion.trim(),
        distrito: form.distrito,
        canton: form.canton,
        provincia: form.provincia,
        referencia: form.referencia.trim(),
        tipo_identificacion: form.tipo_identificacion || null,
        identificacion: form.identificacion || null,
        correo_fe: form.correo_fe.trim() || null,
      })
      .eq("id", clienteId);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Cliente actualizado");
    invalidate(["clientes", "cliente", "ficha-cliente-creditos", "ficha-cliente-ventas", "creditos-cliente", "creditos-pendientes", "ventas-cliente"]);
    onSaved?.({ id: clienteId, nombre });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar cliente</DialogTitle>
          <DialogDescription>Al guardar regresa a la venta con los datos nuevos.</DialogDescription>
        </DialogHeader>

        {!data ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Cargando datos del cliente…</p>
        ) : (
          <div className="space-y-3">
            <Campo label="Nombre completo">
              <Input className="text-base" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </Campo>
            <Campo label="Teléfono">
              <Input className="text-base" type="tel" inputMode="tel" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
            </Campo>
            <div className="grid grid-cols-2 gap-3">
              <OpcionSelect catalogo="tipo_identificacion" label="Tipo de cédula" vacio="Sin cédula" ariaLabel="Tipo de cédula" value={form.tipo_identificacion} onChange={(v) => setForm({ ...form, tipo_identificacion: v })} />
              <Campo label="Cédula">
                <Input className="text-base" inputMode="numeric" value={form.identificacion} onChange={(e) => setForm({ ...form, identificacion: e.target.value.replace(/\D/g, "") })} />
              </Campo>
            </div>
            <Campo label="Correo para factura electrónica">
              <Input className="text-base" type="email" value={form.correo_fe} onChange={(e) => setForm({ ...form, correo_fe: e.target.value })} />
            </Campo>
            <Campo label="Dirección exacta">
              <Input className="text-base" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
            </Campo>
            <DireccionCliente value={form} onChange={(direccion) => setForm((f) => ({ ...f, ...direccion }))} />
            <Campo label="Referencia">
              <Input className="text-base" value={form.referencia} onChange={(e) => setForm({ ...form, referencia: e.target.value })} />
            </Campo>
            <Button className="w-full" size="lg" disabled={busy} onClick={guardar}>
              {busy ? "Guardando…" : "Guardar cambios"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
