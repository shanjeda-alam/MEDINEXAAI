ALTER TABLE public.system_settings ADD COLUMN is_public boolean NOT NULL DEFAULT false;

UPDATE public.system_settings
SET is_public = true
WHERE key IN ('appointment_slot_minutes', 'default_country', 'demo_mode', 'emergency_number', 'max_upload_size_mb');

COMMENT ON COLUMN public.system_settings.is_public IS 'True when the setting may be read by visitors and signed-in users; false means admins only.';

DROP POLICY IF EXISTS settings_anon_select ON public.system_settings;
DROP POLICY IF EXISTS settings_select ON public.system_settings;

CREATE POLICY settings_anon_select ON public.system_settings
  FOR SELECT
  TO anon
  USING (is_public);

CREATE POLICY settings_select ON public.system_settings
  FOR SELECT
  TO authenticated
  USING (is_public OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));