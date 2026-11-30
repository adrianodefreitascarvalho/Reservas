CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  bool_value boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.app_settings TO authenticated;
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read settings" ON public.app_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert settings" ON public.app_settings FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can update settings" ON public.app_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.app_settings (key, bool_value) VALUES ('allow_reservation_delete', false);

GRANT DELETE ON public.reservations TO authenticated;

CREATE OR REPLACE FUNCTION public.check_reservation_delete_allowed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT COALESCE((SELECT bool_value FROM public.app_settings WHERE key = 'allow_reservation_delete'), false) THEN
    RAISE EXCEPTION 'A eliminação de reservas está desativada.';
  END IF;
  RETURN OLD;
END;
$$;
CREATE TRIGGER reservations_delete_guard BEFORE DELETE ON public.reservations
FOR EACH ROW EXECUTE FUNCTION public.check_reservation_delete_allowed();