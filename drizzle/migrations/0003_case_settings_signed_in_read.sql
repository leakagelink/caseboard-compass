DROP POLICY IF EXISTS "Public case settings" ON public.case_settings;
REVOKE SELECT ON public.case_settings FROM anon;
CREATE POLICY "Signed-in players read case settings" ON public.case_settings FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);