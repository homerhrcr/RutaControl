CREATE OR REPLACE FUNCTION public.registrar_pago_venta(p_venta uuid, p_medio text, p_referencia text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE org uuid := public.current_organization_id(); uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR NOT public.is_staff(uid) OR org IS NULL THEN RAISE EXCEPTION 'No autorizado'; END IF;
  UPDATE ventas SET medio_pago = NULLIF(btrim(left(p_medio, 80)), ''), referencia_pago = NULLIF(btrim(left(p_referencia, 120)), '')
  WHERE id = p_venta AND organization_id = org
    AND (vendedor_id = uid OR public.is_admin(uid) OR (carga_id IS NOT NULL AND public.es_equipo_carga(carga_id, uid)));
END $function$;

CREATE OR REPLACE FUNCTION public.registrar_merma_camion(p jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE org uuid:=public.current_organization_id(); uid uuid:=auth.uid(); op uuid:=(p->>'id')::uuid; cid uuid:=(p->>'carga_id')::uuid; pid uuid:=(p->>'producto_id')::uuid; cantidad numeric:=(p->>'cantidad')::numeric; motivo text:=NULLIF(btrim(p->>'motivo'),''); c public.cargas_camion; d public.cargas_camion_detalle;
BEGIN
 IF uid IS NULL OR org IS NULL OR NOT public.is_staff(uid) THEN RAISE EXCEPTION 'No autorizado'; END IF;
 IF op IS NULL OR cantidad IS NULL OR cantidad<=0 OR cantidad::text IN ('NaN','Infinity','-Infinity') OR motivo IS NULL THEN RAISE EXCEPTION 'Indique una cantidad válida y la justificación de la merma'; END IF;
 SELECT * INTO c FROM cargas_camion WHERE id=cid AND organization_id=org FOR UPDATE;
 IF NOT FOUND OR (NOT public.es_equipo_carga(c.id, uid) AND NOT public.is_admin(uid)) THEN RAISE EXCEPTION 'No autorizado para este camión'; END IF;
 IF EXISTS(SELECT 1 FROM auditoria WHERE organization_id=org AND accion='merma_camion' AND detalle->>'id'=op::text) THEN RETURN op; END IF;
 IF c.estado<>'en_ruta' THEN RAISE EXCEPTION 'La carga está cerrada'; END IF;
 SELECT * INTO d FROM cargas_camion_detalle WHERE carga_id=cid AND producto_id=pid AND organization_id=org FOR UPDATE;
 IF NOT FOUND OR cantidad>d.preventa+d.extra-d.vendido-d.devuelto-d.merma THEN RAISE EXCEPTION 'La merma supera las unidades a bordo'; END IF;
 UPDATE cargas_camion_detalle SET merma=merma+cantidad WHERE id=d.id;
 UPDATE cargas_camion SET notas=concat_ws(E'\n',notas,'Merma: '||d.nombre_producto||' · '||cantidad||' unidades · '||motivo),updated_at=now() WHERE id=cid;
 INSERT INTO auditoria(organization_id,usuario_id,accion,entidad,detalle) VALUES(org,uid,'merma_camion','cargas_camion',p||jsonb_build_object('fecha',now(),'nombre_producto',d.nombre_producto));
 RETURN op;
END $function$;