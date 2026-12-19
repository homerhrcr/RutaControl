-- El abono pertenece a la ruta asignada al cliente, no a la ruta que se está trabajando.
ALTER TABLE public.abonos ADD COLUMN IF NOT EXISTS ruta_id UUID REFERENCES public.rutas(id) ON DELETE SET NULL;

-- Backfill: cada abono existente toma la ruta actual de su cliente
UPDATE public.abonos a
SET ruta_id = c.ruta_id
FROM public.clientes c
WHERE a.cliente_id = c.id
  AND a.ruta_id IS NULL
  AND c.ruta_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS abonos_ruta_id_idx ON public.abonos (ruta_id);
