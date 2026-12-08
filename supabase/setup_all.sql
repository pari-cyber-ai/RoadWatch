-- ============================================================================
-- RoadWatch — Complete Supabase Setup (Migrations 001–004 + Seed Data)
-- Paste this entire file into the Supabase Dashboard -> SQL Editor and run once.
-- ============================================================================

-- ============================================================================
-- 001: ENUMS, TABLES & INDEXES
-- ============================================================================

CREATE TYPE public.user_role AS ENUM ('citizen', 'authority', 'worker');

CREATE TYPE public.issue_category AS ENUM (
  'pothole',
  'fallen_tree',
  'waterlogging',
  'accident',
  'construction'
);

CREATE TYPE public.issue_severity AS ENUM ('low', 'medium', 'high', 'critical');

CREATE TYPE public.issue_status AS ENUM (
  'reported',
  'assigned',
  'in_progress',
  'resolved',
  'rejected'
);

CREATE TABLE public.profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name    text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email        text NOT NULL,
  phone        text,
  role         public.user_role NOT NULL DEFAULT 'citizen',
  department   text,
  is_available boolean NOT NULL DEFAULT true,
  avatar_url   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.issues (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_worker_id   uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_by          uuid REFERENCES public.profiles(id) ON DELETE SET NULL,

  title                text NOT NULL CHECK (char_length(trim(title)) BETWEEN 4 AND 120),
  description          text NOT NULL CHECK (char_length(trim(description)) >= 10),
  category             public.issue_category NOT NULL,
  severity             public.issue_severity NOT NULL DEFAULT 'medium',
  status               public.issue_status NOT NULL DEFAULT 'reported',

  latitude             double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude            double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  address              text,
  impact_radius_m      integer NOT NULL DEFAULT 50 CHECK (impact_radius_m BETWEEN 10 AND 500),

  photo_url            text,
  resolution_photo_url text,
  resolution_notes     text,
  rejection_reason     text,

  confirmations_count  integer NOT NULL DEFAULT 1 CHECK (confirmations_count >= 1),
  base_priority_score  integer NOT NULL DEFAULT 0,

  assigned_at          timestamptz,
  resolved_at          timestamptz,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.issue_confirmations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id   uuid NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issue_id, user_id)
);

CREATE TABLE public.issue_updates (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id        uuid NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  actor_id        uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_role      public.user_role NOT NULL,
  previous_status public.issue_status,
  new_status      public.issue_status NOT NULL,
  comment         text,
  photo_url       text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_role ON public.profiles (role);
CREATE INDEX idx_issues_status ON public.issues (status);
CREATE INDEX idx_issues_category ON public.issues (category);
CREATE INDEX idx_issues_reporter_id ON public.issues (reporter_id);
CREATE INDEX idx_issues_assigned_worker ON public.issues (assigned_worker_id);
CREATE INDEX idx_issues_created_at_desc ON public.issues (created_at DESC);
CREATE INDEX idx_issues_lat_lng ON public.issues (latitude, longitude);
CREATE INDEX idx_issue_confirmations_issue_id ON public.issue_confirmations (issue_id);
CREATE INDEX idx_issue_updates_issue_id_created ON public.issue_updates (issue_id, created_at ASC);

-- ============================================================================
-- 002: FUNCTIONS, TRIGGERS & VIEWS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    'citizen'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.compute_issue_defaults_and_priority()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  cat_weight integer;
  sev_points integer;
  conf_bonus integer;
BEGIN
  IF TG_OP = 'INSERT' AND NEW.impact_radius_m = 50 THEN
    NEW.impact_radius_m := CASE NEW.category
      WHEN 'accident'     THEN 120
      WHEN 'fallen_tree'  THEN 100
      WHEN 'waterlogging' THEN 90
      WHEN 'construction' THEN 75
      WHEN 'pothole'      THEN 35
    END;
  END IF;

  cat_weight := CASE NEW.category
    WHEN 'accident'     THEN 40
    WHEN 'fallen_tree'  THEN 35
    WHEN 'waterlogging' THEN 30
    WHEN 'construction' THEN 20
    WHEN 'pothole'      THEN 15
  END;

  sev_points := CASE NEW.severity
    WHEN 'critical' THEN 30
    WHEN 'high'     THEN 20
    WHEN 'medium'   THEN 10
    WHEN 'low'      THEN 5
  END;

  conf_bonus := LEAST(GREATEST(NEW.confirmations_count - 1, 0) * 3, 25);

  NEW.base_priority_score := cat_weight + sev_points + conf_bonus;
  NEW.updated_at := now();

  IF TG_OP = 'UPDATE' THEN
    IF public.current_user_role() = 'worker' THEN
      NEW.reporter_id := OLD.reporter_id;
      NEW.assigned_worker_id := OLD.assigned_worker_id;
      NEW.assigned_by := OLD.assigned_by;
      NEW.title := OLD.title;
      NEW.description := OLD.description;
      NEW.category := OLD.category;
      NEW.severity := OLD.severity;
      NEW.latitude := OLD.latitude;
      NEW.longitude := OLD.longitude;
      NEW.address := OLD.address;
      NEW.impact_radius_m := OLD.impact_radius_m;
      NEW.photo_url := OLD.photo_url;
      NEW.rejection_reason := OLD.rejection_reason;

      IF NOT (
        (OLD.status = 'assigned' AND NEW.status IN ('assigned', 'in_progress'))
        OR (OLD.status = 'in_progress' AND NEW.status IN ('in_progress', 'resolved'))
      ) THEN
        RAISE EXCEPTION 'Invalid worker status transition from % to %', OLD.status, NEW.status;
      END IF;
    END IF;

    IF NEW.status = 'assigned' AND OLD.status <> 'assigned' AND NEW.assigned_at IS NULL THEN
      NEW.assigned_at := now();
    END IF;
    IF NEW.status = 'resolved' AND OLD.status <> 'resolved' THEN
      NEW.resolved_at := now();
    ELSIF NEW.status <> 'resolved' AND OLD.status = 'resolved' THEN
      NEW.resolved_at := NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_issues_compute_priority
  BEFORE INSERT OR UPDATE ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.compute_issue_defaults_and_priority();

CREATE OR REPLACE FUNCTION public.sync_issue_confirmations_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_issue_id uuid;
  total_extra integer;
BEGIN
  target_issue_id := COALESCE(NEW.issue_id, OLD.issue_id);
  SELECT COUNT(*)::integer INTO total_extra
  FROM public.issue_confirmations
  WHERE issue_id = target_issue_id;

  UPDATE public.issues
  SET confirmations_count = 1 + total_extra
  WHERE id = target_issue_id;

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_sync_confirmations
  AFTER INSERT OR DELETE ON public.issue_confirmations
  FOR EACH ROW EXECUTE FUNCTION public.sync_issue_confirmations_count();

CREATE OR REPLACE VIEW public.issues_ranked
WITH (security_invoker = false)
AS
SELECT
  i.*,
  rep.full_name AS reporter_name,
  wrk.full_name AS assigned_worker_name,
  wrk.department AS assigned_worker_department,
  CASE
    WHEN i.status IN ('resolved', 'rejected') THEN i.base_priority_score
    ELSE i.base_priority_score + LEAST(FLOOR(EXTRACT(EPOCH FROM (now() - i.created_at)) / 43200)::integer, 15)
  END AS effective_priority_score
FROM public.issues i
LEFT JOIN public.profiles rep ON rep.id = i.reporter_id
LEFT JOIN public.profiles wrk ON wrk.id = i.assigned_worker_id;

GRANT SELECT ON public.issues_ranked TO anon, authenticated;

-- ============================================================================
-- 003: ROW-LEVEL SECURITY (RLS) & STORAGE BUCKET
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_updates ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "Users read own profile; authority reads all profiles"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.current_user_role() = 'authority');

CREATE POLICY "Users update own profile (role immutable via trigger/check)"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  );

-- ISSUES
CREATE POLICY "Anyone can view issues for live map and public stats"
  ON public.issues FOR SELECT
  USING (true);

CREATE POLICY "Authenticated citizens/users can report new issues"
  ON public.issues FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = reporter_id
    AND status = 'reported'
    AND assigned_worker_id IS NULL
  );

CREATE POLICY "Authority can update any issue"
  ON public.issues FOR UPDATE
  TO authenticated
  USING (public.current_user_role() = 'authority')
  WITH CHECK (public.current_user_role() = 'authority');

CREATE POLICY "Assigned worker can update status and resolution fields"
  ON public.issues FOR UPDATE
  TO authenticated
  USING (
    public.current_user_role() = 'worker'
    AND assigned_worker_id = auth.uid()
  )
  WITH CHECK (
    public.current_user_role() = 'worker'
    AND assigned_worker_id = auth.uid()
    AND status IN ('in_progress', 'resolved')
  );

-- ISSUE CONFIRMATIONS
CREATE POLICY "Anyone can view confirmations"
  ON public.issue_confirmations FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can confirm an issue"
  ON public.issue_confirmations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove their own confirmation"
  ON public.issue_confirmations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ISSUE UPDATES
CREATE POLICY "Anyone can view issue timeline updates"
  ON public.issue_updates FOR SELECT
  USING (true);

CREATE POLICY "Authenticated actors can append valid timeline updates"
  ON public.issue_updates FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = actor_id
    AND actor_role = public.current_user_role()
    AND (
      public.current_user_role() = 'authority'
      OR EXISTS (
        SELECT 1 FROM public.issues i
        WHERE i.id = issue_id
          AND (
            (i.reporter_id = auth.uid() AND new_status = 'reported')
            OR i.assigned_worker_id = auth.uid()
          )
      )
    )
  );

-- STORAGE BUCKET
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'issue-photos',
  'issue-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access for issue photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'issue-photos');

CREATE POLICY "Authenticated users can upload into their own folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'issue-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- 004: REALTIME PUBLICATION
-- ============================================================================

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.issues, public.issue_updates;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

-- ============================================================================
-- SEED DATA (Demo Accounts + Sample Road Issues)
-- Demo password for all 4 seeded accounts: Password123!
-- ============================================================================

DO $$
DECLARE
  v_citizen_id   uuid := '11111111-1111-4111-8111-111111111101';
  v_authority_id uuid := '11111111-1111-4111-8111-111111111102';
  v_worker1_id   uuid := '11111111-1111-4111-8111-111111111103';
  v_worker2_id   uuid := '11111111-1111-4111-8111-111111111104';

  v_issue_1 uuid := '22222222-2222-4222-8222-222222222201';
  v_issue_2 uuid := '22222222-2222-4222-8222-222222222202';
  v_issue_3 uuid := '22222222-2222-4222-8222-222222222203';
  v_issue_4 uuid := '22222222-2222-4222-8222-222222222204';
  v_issue_5 uuid := '22222222-2222-4222-8222-222222222205';
  v_issue_6 uuid := '22222222-2222-4222-8222-222222222206';
BEGIN
  -- 1. Seed Auth Users (trigger auto-creates profiles)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token
  )
  VALUES
    (
      v_citizen_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'citizen@roadwatch.demo', extensions.crypt('Password123!', extensions.gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Aarav Citizen"}',
      now(), now(), '', ''
    ),
    (
      v_authority_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'authority@roadwatch.demo', extensions.crypt('Password123!', extensions.gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Inspector Priya Verma"}',
      now(), now(), '', ''
    ),
    (
      v_worker1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'worker1@roadwatch.demo', extensions.crypt('Password123!', extensions.gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rohan Crew Lead"}',
      now(), now(), '', ''
    ),
    (
      v_worker2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'worker2@roadwatch.demo', extensions.crypt('Password123!', extensions.gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Vikram Field Tech"}',
      now(), now(), '', ''
    )
  ON CONFLICT (id) DO NOTHING;

  -- 2. Promote authority & worker roles
  UPDATE public.profiles SET role = 'authority', department = 'Traffic Control HQ' WHERE id = v_authority_id;
  UPDATE public.profiles SET role = 'worker', department = 'Road Maintenance' WHERE id = v_worker1_id;
  UPDATE public.profiles SET role = 'worker', department = 'Drainage & Debris' WHERE id = v_worker2_id;

  -- 3. Seed Sample Issues (Delhi/NCR coordinates for immediate map visibility)
  INSERT INTO public.issues (
    id, reporter_id, assigned_worker_id, assigned_by,
    title, description, category, severity, status,
    latitude, longitude, address,
    assigned_at, resolved_at, created_at
  )
  VALUES
    (
      v_issue_1, v_citizen_id, NULL, NULL,
      'Deep pothole near Connaught Place Outer Circle',
      'Large crater in the left lane causing sudden braking and two-wheeler skids during peak traffic.',
      'pothole', 'high', 'reported',
      28.6328, 77.2197, 'Outer Circle, Connaught Place, New Delhi',
      NULL, NULL, now() - interval '18 hours'
    ),
    (
      v_issue_2, v_citizen_id, v_worker2_id, v_authority_id,
      'Fallen neem tree blocking two lanes on Tilak Marg',
      'Heavy branch and trunk across the southbound carriageway after last night windstorm.',
      'fallen_tree', 'critical', 'assigned',
      28.6184, 77.2356, 'Tilak Marg, Near India Gate, New Delhi',
      now() - interval '2 hours', NULL, now() - interval '6 hours'
    ),
    (
      v_issue_3, v_citizen_id, v_worker1_id, v_authority_id,
      'Severe waterlogging under Minto Bridge',
      'Knee-deep rainwater accumulation blocking sedan and auto traffic under the railway underpass.',
      'waterlogging', 'high', 'in_progress',
      28.6365, 77.2248, 'Minto Road Underpass, New Delhi',
      now() - interval '4 hours', NULL, now() - interval '10 hours'
    ),
    (
      v_issue_4, v_citizen_id, NULL, NULL,
      'Two-vehicle collision at ITO Junction',
      'Rear-end collision blocking the eastbound signal approach; traffic backed up 400 meters.',
      'accident', 'critical', 'reported',
      28.6289, 77.2412, 'ITO Crossing, Vikas Marg, New Delhi',
      NULL, NULL, now() - interval '1 hour'
    ),
    (
      v_issue_5, v_citizen_id, v_worker1_id, v_authority_id,
      'Unmarked metro utility excavation on Barakhamba Rd',
      'Single-lane barricade with uneven gravel edge narrowing the evening commute corridor.',
      'construction', 'medium', 'assigned',
      28.6299, 77.2244, 'Barakhamba Road, New Delhi',
      now() - interval '12 hours', NULL, now() - interval '28 hours'
    ),
    (
      v_issue_6, v_citizen_id, v_worker1_id, v_authority_id,
      'Patched asphalt depression on Janpath Road',
      'Surface depression near crosswalk was leveled and hot-mix asphalt compacted.',
      'pothole', 'medium', 'resolved',
      28.6242, 77.2189, 'Janpath Road, New Delhi',
      now() - interval '36 hours', now() - interval '8 hours', now() - interval '48 hours'
    )
  ON CONFLICT (id) DO NOTHING;

  -- 4. Seed sample confirmation & timeline updates
  INSERT INTO public.issue_confirmations (issue_id, user_id)
  VALUES (v_issue_1, v_authority_id), (v_issue_4, v_worker1_id)
  ON CONFLICT (issue_id, user_id) DO NOTHING;

  INSERT INTO public.issue_updates (issue_id, actor_id, actor_role, previous_status, new_status, comment, created_at)
  VALUES
    (v_issue_2, v_citizen_id, 'citizen', NULL, 'reported', 'Tree fell across southbound lanes.', now() - interval '6 hours'),
    (v_issue_2, v_authority_id, 'authority', 'reported', 'assigned', 'Dispatched Drainage & Debris crew with chainsaw unit.', now() - interval '2 hours'),
    (v_issue_3, v_worker1_id, 'worker', 'assigned', 'in_progress', 'Pumping unit deployed on-site to clear underpass.', now() - interval '1 hour'),
    (v_issue_6, v_worker1_id, 'worker', 'in_progress', 'resolved', 'Cold-mix patch compacted and road reopened safely.', now() - interval '8 hours')
  ON CONFLICT DO NOTHING;
END;
$$;

-- ============================================================================
-- HELPER: Promote any newly signed-up user to authority or worker:
--   UPDATE public.profiles SET role = 'authority' WHERE email = 'you@example.com';
--   UPDATE public.profiles SET role = 'worker', department = 'Road Maintenance' WHERE email = 'worker@example.com';
-- ============================================================================

