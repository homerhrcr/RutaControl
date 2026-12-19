DROP POLICY IF EXISTS "Productos read" ON public.productos;
CREATE POLICY "Productos read" ON public.productos
  FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()) OR public.is_platform_admin(auth.uid()));