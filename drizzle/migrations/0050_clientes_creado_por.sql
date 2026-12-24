ALTER TABLE public.clientes
  ADD COLUMN creado_por uuid,
  ADD COLUMN creado_por_nombre text;

COMMENT ON COLUMN public.clientes.creado_por IS 'Usuario que creó el cliente; lo fija el trigger trg_clientes_creador. NULL en clientes anteriores al registro.';

CREATE INDEX clientes_creado_por_idx ON public.clientes (creado_por);

CREATE OR REPLACE FUNCTION public.trg_cliente_creador()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Con sesión, el creador siempre es quien inserta (no se puede falsear desde la app).
    IF v_uid IS NOT NULL THEN
      NEW.creado_por := v_uid;
      NEW.creado_por_nombre := NULL;
    END IF;
    IF NEW.creado_por IS NOT NULL AND NEW.creado_por_nombre IS NULL THEN
      SELECT p.nombre INTO NEW.creado_por_nombre FROM public.profiles p WHERE p.id = NEW.creado_por;
    END IF;
  ELSIF v_uid IS NOT NULL THEN
    -- Las ediciones desde la app nunca cambian el creador.
    NEW.creado_por := OLD.creado_por;
    NEW.creado_por_nombre := OLD.creado_por_nombre;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.trg_cliente_creador() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_clientes_creador
  BEFORE INSERT OR UPDATE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.trg_cliente_creador();

CREATE TRIGGER audit_clientes
  AFTER INSERT OR UPDATE OR DELETE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.log_auditoria();