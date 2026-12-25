CREATE TABLE public.cargas_camion_equipo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT public.current_organization_id() REFERENCES public.organizations(id),
  carga_id uuid NOT NULL REFERENCES public.cargas_camion(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  nombre text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (carga_id, user_id)
);
CREATE INDEX cargas_camion_equipo_user_idx ON public.cargas_camion_equipo (user_id);
CREATE INDEX cargas_camion_equipo_org_idx ON public.cargas_camion_equipo (organization_id);
GRANT SELECT ON public.cargas_camion_equipo TO authenticated;
GRANT ALL ON public.cargas_camion_equipo TO service_role;
ALTER TABLE public.cargas_camion_equipo ENABLE ROW LEVEL SECURITY;
CREATE POLICY org_scope ON public.cargas_camion_equipo AS RESTRICTIVE FOR ALL TO authenticated USING (organization_id = public.current_organization_id());
CREATE POLICY staff_read ON public.cargas_camion_equipo FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

CREATE OR REPLACE FUNCTION public.es_equipo_carga(p_carga uuid, p_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $fn$
  SELECT EXISTS (SELECT 1 FROM public.cargas_camion c WHERE c.id = p_carga AND c.organization_id = public.current_organization_id()
    AND (c.vendedor_id = p_uid OR EXISTS (SELECT 1 FROM public.cargas_camion_equipo e WHERE e.carga_id = c.id AND e.user_id = p_uid)));
$fn$;
REVOKE ALL ON FUNCTION public.es_equipo_carga(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.es_equipo_carga(uuid, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guardar_equipo_carga(p_carga uuid, p_usuarios uuid[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE org uuid := public.current_organization_id(); uid uuid := auth.uid(); c public.cargas_camion; ids uuid[];
BEGIN
  IF uid IS NULL OR org IS NULL OR NOT public.is_admin(uid) THEN RAISE EXCEPTION 'Solo un administrador puede definir el equipo del camión'; END IF;
  SELECT * INTO c FROM cargas_camion WHERE id = p_carga AND organization_id = org FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Carga no encontrada'; END IF;
  IF c.estado = 'cerrada' THEN RAISE EXCEPTION 'La carga ya fue liquidada; su equipo no se puede cambiar'; END IF;
  SELECT COALESCE(array_agg(DISTINCT u), '{}') INTO ids FROM unnest(COALESCE(p_usuarios, '{}'::uuid[])) u WHERE u IS NOT NULL AND u <> c.vendedor_id;
  IF EXISTS (SELECT 1 FROM unnest(ids) u WHERE NOT EXISTS (SELECT 1 FROM organization_members m WHERE m.organization_id = org AND m.user_id = u AND m.estado = 'active')) THEN
    RAISE EXCEPTION 'Uno de los usuarios no pertenece a esta empresa';
  END IF;
  DELETE FROM cargas_camion_equipo WHERE carga_id = p_carga AND organization_id = org AND user_id <> ALL (ids);
  INSERT INTO cargas_camion_equipo (organization_id, carga_id, user_id, nombre)
    SELECT org, p_carga, u, COALESCE((SELECT pr.nombre FROM profiles pr WHERE pr.id = u), '') FROM unnest(ids) u
    ON CONFLICT (carga_id, user_id) DO NOTHING;
  UPDATE cargas_camion SET updated_at = now() WHERE id = p_carga;
  INSERT INTO auditoria (organization_id, usuario_id, accion, entidad, detalle) VALUES (org, uid, 'equipo_carga', 'cargas_camion', jsonb_build_object('carga_id', p_carga, 'equipo', to_jsonb(ids)));
END $fn$;
REVOKE ALL ON FUNCTION public.guardar_equipo_carga(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guardar_equipo_carga(uuid, uuid[]) TO authenticated, service_role;

DO $do$
DECLARE f text; def text; nuevo text;
BEGIN
  FOREACH f IN ARRAY ARRAY['vender_desde_camion', 'registrar_merma_camion'] LOOP
    SELECT pg_get_functiondef(p.oid) INTO STRICT def FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname = f;
    nuevo := replace(def, '(c.vendedor_id<>uid AND NOT public.is_admin(uid))', '(NOT public.es_equipo_carga(c.id, uid) AND NOT public.is_admin(uid))');
    IF nuevo = def THEN RAISE EXCEPTION 'No se pudo actualizar la autorización de %', f; END IF;
    EXECUTE nuevo;
  END LOOP;
END $do$;