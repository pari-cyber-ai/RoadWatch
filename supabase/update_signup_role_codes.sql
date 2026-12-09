-- ============================================================================
-- RoadWatch — Role-Based Signup Trigger Update (Safe for Existing Users)
-- Paste into Supabase SQL Editor and run once.
-- Change the two placeholder access codes below before running in production.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_worker_code    text := 'RW-WORKER-2026';   -- <-- Change placeholder worker code
  v_authority_code text := 'RW-AUTH-2026';     -- <-- Change placeholder authority code
  v_requested_role text;
  v_access_code    text;
  v_assigned_role  public.user_role := 'citizen';
BEGIN
  v_requested_role := lower(trim(COALESCE(NEW.raw_user_meta_data ->> 'requested_role', 'citizen')));
  v_access_code    := trim(COALESCE(NEW.raw_user_meta_data ->> 'access_code', ''));

  IF v_requested_role = 'worker' AND v_access_code = v_worker_code THEN
    v_assigned_role := 'worker';
  ELSIF v_requested_role = 'authority' AND v_access_code = v_authority_code THEN
    v_assigned_role := 'authority';
  ELSE
    v_assigned_role := 'citizen';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    v_assigned_role
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

