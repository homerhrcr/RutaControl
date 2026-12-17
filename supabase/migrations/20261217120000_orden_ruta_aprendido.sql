CREATE TABLE IF NOT EXISTS public.orden_ruta_aprendido (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT public.current_organization_id() REFERENCES public.organizations(id) ON DELETE CASCADE,
  ruta_id uuid NOT NULL REFERENCES public.rutas(id) ON DELETE CASCADE,
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  posicion integer NOT NULL DEFAULT 0,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orden_ruta_aprendido_org_ruta_cliente_key UNIQUE (organization_id, ruta_id, cliente_id)
);

GRANT SELECT, INSERT, UPDATE ON public.orden_ruta_aprendido TO authenticated;
GRANT ALL ON public.orden_ruta_aprendido TO service_role;

ALTER TABLE public.orden_ruta_aprendido ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orden_ruta_aprendido_select_org" ON public.orden_ruta_aprendido;
CREATE POLICY "orden_ruta_aprendido_select_org" ON public.orden_ruta_aprendido
  FOR SELECT TO authenticated
  USING (organization_id = public.current_organization_id());

DROP POLICY IF EXISTS "orden_ruta_aprendido_insert_org" ON public.orden_ruta_aprendido;
CREATE POLICY "orden_ruta_aprendido_insert_org" ON public.orden_ruta_aprendido
  FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.current_organization_id());

DROP POLICY IF EXISTS "orden_ruta_aprendido_update_org" ON public.orden_ruta_aprendido;
CREATE POLICY "orden_ruta_aprendido_update_org" ON public.orden_ruta_aprendido
  FOR UPDATE TO authenticated
  USING (organization_id = public.current_organization_id())
  WITH CHECK (organization_id = public.current_organization_id());
