# RoadWatch — Project Specification (`PROJECT_SPEC.md`)

> **Smart Road Issue Reporting, Hazard-Aware Routing & Municipal Dispatch Platform for Intelligent Transportation Systems (ITS)**

---

## 1. Project Overview

**RoadWatch** is a full-stack Intelligent Transportation Systems (ITS) web application that connects citizens, municipal/traffic authorities, and field maintenance workers in a closed-loop road hazard lifecycle:

1. **Crowdsourced Sensing:** Citizens report road hazards (potholes, fallen trees, waterlogging, accidents, construction) with geolocation and photographic evidence, and confirm nearby existing reports.
2. **Real-Time Situational Awareness:** All verified/active incidents appear on a live interactive OpenStreetMap dashboard powered by Supabase Realtime.
3. **Hazard-Aware Routing (ITS):** Commuters request routes between any origin and destination; `turf.js` constructs spatial impact buffers around active incidents and suggests alternative routes that bypass affected road segments.
4. **Priority-Ranked Dispatch:** Authorities view a dynamically prioritized issue queue (weighted by hazard severity, category risk, citizen confirmations, and unresolved age) and assign field workers.
5. **Closed-Loop Resolution & Public Transparency:** Field workers update job statuses and upload proof-of-resolution photos, automatically clearing route hazards and updating public performance charts.

### 1.1 Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend Framework** | React 18+ with Vite | Fast SPA build, component-based UI |
| **Styling** | Tailwind CSS + Lucide Icons | Responsive utility-first UI (desktop dashboards + mobile-friendly worker/citizen views) |
| **Routing** | React Router DOM | Role-aware navigation and protected routes |
| **Backend / BaaS** | Supabase (PostgreSQL, Auth, Storage, Realtime) | Relational storage, role-based access via RLS, photo buckets, WebSocket live sync |
| **Mapping** | Leaflet (`react-leaflet`) + OpenStreetMap | Interactive map tiles, custom category markers, route polylines, click-to-pick coordinates |
| **Geospatial & ITS Routing** | `turf.js` (`@turf/turf`) + OSRM / OpenRouteService + Nominatim | Hazard buffer polygons, route-hazard intersection detection, detour waypoint synthesis, duplicate proximity checks, geocoding |
| **Data Visualization** | Recharts | Public analytics (KPIs, category breakdown, resolution trends, SLA metrics) |

### 1.2 User Roles

| Role | Access Level | Primary Responsibilities |
| :--- | :--- | :--- |
| **Public (Unauthenticated)** | Read-only | View Live Issue Map, use Hazard-Aware Route Planner, view Public Progress Stats |
| **`citizen`** | Authenticated (default on sign-up) | Submit road issue reports with photo & location, confirm/upvote nearby issues, track personal report history |
| **`authority`** | Authenticated (pre-seeded / admin-promoted) | View priority-ranked queue, inspect reports, assign/reassign workers, adjust severity, reject invalid/spam reports |
| **`worker`** | Authenticated (pre-seeded / admin-promoted) | View assigned tasks, update status (`assigned` → `in_progress` → `resolved`), upload resolution proof photo & notes |

---

## 2. Complete Feature List

### 2.1 Public & Shared Features

1. **Live Issue Map**
   - Full-viewport interactive OpenStreetMap rendered with Leaflet.
   - Distinct color-coded markers/icons per issue category (`pothole`, `fallen_tree`, `waterlogging`, `accident`, `construction`) and status badge indicators.
   - Optional hazard impact buffer overlay (translucent circles generated via `turf.buffer`) illustrating road-block/slowdown zones.
   - Filter bar for **Category**, **Status** (active vs. resolved), **Severity**, and **Search by area**.
   - Marker popups displaying thumbnail photo, category, severity, status, confirmation count, relative timestamp, and a **"View Full Details"** modal trigger.
   - **Real-Time Sync:** Subscribes to Supabase Realtime (`postgres_changes` on `issues` and `issue_updates`) so new reports, assignments, and resolutions appear immediately without page reload.

2. **Smart Alternative Route Suggestions (ITS Hazard Avoidance)**
   - Origin & Destination input via:
     - Address/place search (Nominatim forward geocoding, debounced).
     - Click-on-map pin selection.
     - Browser Geolocation ("Use Current Location" for origin).
   - **Spatial Hazard Evaluation (`turf.js`):**
     - Fetches active unresolved issues (`reported`, `assigned`, `in_progress`).
     - Buffers each active issue using `turf.buffer(point, impact_radius_m, { units: 'meters' })` (see radii table in Section 2.5).
     - Fetches up to 3 candidate routes from OSRM (`alternatives=true`, GeoJSON geometry) — or OpenRouteService `avoid_polygons` when configured.
     - Tests every candidate route polyline against all active hazard buffers using `turf.booleanIntersects` / `turf.lineIntersect` and counts intersected issues.
   - **Automatic Detour Generation:**
     - If the fastest/primary route intersects one or more active hazards:
       1. Highlights the intersecting hazards on the map (`HazardAlertBanner`).
       2. Selects a hazard-free alternative route returned by OSRM if one exists.
       3. If *all* default OSRM routes intersect a hazard, computes perpendicular bypass waypoints outside the hazard buffer (`turf.bearing` + `turf.destination`) and re-queries OSRM via the detour waypoint(s) to synthesize an avoidance route.
   - **Route Comparison UI:**
     - Renders **Primary Route** (red/dashed if hazardous) and **Recommended Safe Route** (emerald/solid) simultaneously on the map.
     - Displays distance (km), estimated travel time (min), delta (`+1.2 km / +4 min`), and list of avoided hazards.

3. **Public Progress & Transparency Stats**
   - **KPI Summary Cards:** Total Reported Issues, Currently Active Issues, Resolved Issues, Overall Resolution Rate (%), and Average Resolution Time (hours).
   - **Recharts Visualizations:**
     - *Issues by Category* (Bar Chart comparing active vs. resolved per hazard type).
     - *Status Pipeline Breakdown* (Donut/Pie Chart: Reported, Assigned, In Progress, Resolved).
     - *30-Day Report vs. Resolution Trend* (Dual Area/Line Chart showing intake vs. closure velocity).
     - *Average Resolution Time by Category* (Horizontal Bar Chart highlighting bottleneck categories).
   - **Recent Resolutions Feed:** Showcase of recently resolved issues with before/after photos and completion notes.

### 2.2 Citizen Features

1. **Authentication & Profile**
   - Email/password sign-up & sign-in via Supabase Auth.
   - New sign-ups automatically receive the `citizen` role via database trigger.
2. **Issue Reporting Workflow**
   - Category selector: `pothole`, `fallen_tree`, `waterlogging`, `accident`, `construction`.
   - Severity selector (`low`, `medium`, `high`, `critical`) with smart defaults per category (e.g., `accident` defaults to `critical`, `pothole` defaults to `medium`).
   - Location picker: GPS auto-detect (`navigator.geolocation`), draggable/clickable Leaflet pin, and automatic reverse-geocoded street/landmark label (Nominatim).
   - Photo upload: File picker / mobile camera capture, client-side validation (JPEG/PNG/WebP, max 5 MB) and compression before uploading to Supabase Storage (`issue-photos`).
   - **Nearby Duplicate Prevention (`turf.distance`):** Before inserting, checks active issues within **50 meters** of the chosen coordinates with the same category. If found, prompts the citizen to **Confirm / Upvote ("Still Here")** the existing issue instead of creating a duplicate (citizen can still override if it is genuinely a separate incident).
3. **Citizen Confirmation ("Still Here")**
   - Authenticated citizens can confirm any active issue once (`UNIQUE (issue_id, user_id)`), boosting `confirmations_count` and elevating the issue's priority score.
4. **My Reports Tracking**
   - Personal list of submitted issues with real-time status badges, timeline history (`issue_updates`), assigned worker name (once dispatched), and resolution proof photo when resolved.

### 2.3 Authority Features

1. **Priority-Ranked Issue Dashboard**
   - Split or tabular workspace paired with a synchronized mini-map.
   - Issues ranked descending by `effective_priority_score` (combining category risk, severity, community confirmations, and age escalation).
   - Filters by status, category, severity, and unassigned-only toggle.
   - Transparent score breakdown tooltip explaining *why* an issue ranks at the top.
2. **Worker Assignment & Triage**
   - View list of registered `worker` profiles along with each worker's current active task count (`assigned` + `in_progress`) and department.
   - Assign or reassign an issue to a worker with optional authority notes and severity override (transitions status to `assigned`).
   - Reject invalid, duplicate, or false reports (`rejected` status with mandatory `rejection_reason`).

### 2.4 Worker Features

1. **Mobile-Friendly Field Task Panel**
   - Lists only tasks assigned to the logged-in worker, sorted by priority score and status (`assigned` and `in_progress` first, with a tab for `resolved` history).
   - Quick "Navigate to Site" external link (opens OpenStreetMap / Google Maps directions to `latitude, longitude`).
2. **Status Progression & Proof of Resolution**
   - **Start Work:** Transition `assigned` → `in_progress` with optional field note.
   - **Mark Resolved:** Transition `in_progress` → `resolved` with mandatory completion notes and **resolution proof photo** uploaded to Supabase Storage.
   - Updating to `resolved` immediately sets `resolved_at`, logs an audit entry in `issue_updates`, updates public stats, and removes the hazard buffer from active ITS routing.

### 2.5 Domain Configuration Reference (Categories, Radii & Priority Formula)

#### Issue Categories & Default Spatial Impact

| Category Key | Display Label | Default Severity | Default `impact_radius_m` (for `turf.buffer`) | Base Category Weight |
| :--- | :--- | :--- | :---: | :---: |
| `accident` | Accident / Collision | `critical` | `120 m` | `40` |
| `fallen_tree` | Fallen Tree / Debris | `high` | `100 m` | `35` |
| `waterlogging` | Waterlogging / Flooding | `high` | `90 m` | `30` |
| `construction` | Road Construction / Blockade | `medium` | `75 m` | `20` |
| `pothole` | Pothole / Surface Damage | `medium` | `35 m` | `15` |

#### Deterministic Priority Score Formula (`0`–`100+` scale)

$$\text{Effective Priority Score} = \text{Category Weight} + \text{Severity Points} + \text{Confirmation Bonus} + \text{Age Escalation}$$

- **Category Weight:** `accident` = 40, `fallen_tree` = 35, `waterlogging` = 30, `construction` = 20, `pothole` = 15
- **Severity Points:** `critical` = 30, `high` = 20, `medium` = 10, `low` = 5
- **Confirmation Bonus:** $\min((\text{confirmations\_count} - 1) \times 3,\; 25)$ *(first report counts as `1`, each additional citizen confirmation adds +3 up to +25)*
- **Age Escalation (for unresolved issues):** $\min(\lfloor \text{hours\_open} / 12 \rfloor,\; 15)$ *(adds +1 every 12 hours open, capped at +15)*

#### Allowed Status State Transitions

```
reported ──(authority assigns worker)──► assigned ──(worker starts)──► in_progress ──(worker resolves + proof)──► resolved
    │                                        │                              │
    └──(authority rejects)──► rejected ◄─────┴────(authority rejects)───────┘
```
*(Authority may also reassign an `assigned` or `in_progress` issue to a different worker, or reopen a `resolved` issue back to `assigned` if recurring.)*

---

## 3. Database Schema (Supabase PostgreSQL)

### 3.1 Entity-Relationship Overview

```
auth.users (Supabase managed)
    │ 1:1 (trigger on signup)
    ▼
public.profiles ◄──────────────────────────┐
    │ 1:N (reporter_id)                    │ N:1 (assigned_worker_id / assigned_by)
    ▼                                      │
public.issues ─────────────────────────────┘
    ├── 1:N ──► public.issue_confirmations (UNIQUE issue_id, user_id)
    └── 1:N ──► public.issue_updates (audit trail & status timeline)
```

### 3.2 Enums & Core Tables

```sql
-- ============================================================
-- 1. ENUMS
-- ============================================================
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

-- ============================================================
-- 2. PROFILES (1:1 with auth.users)
-- ============================================================
CREATE TABLE public.profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name    text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email        text NOT NULL,
  phone        text,
  role         public.user_role NOT NULL DEFAULT 'citizen',
  department   text,              -- e.g. 'Road Maintenance', 'Drainage', 'Traffic Control'
  is_available boolean NOT NULL DEFAULT true,
  avatar_url   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 3. ISSUES
-- ============================================================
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

-- ============================================================
-- 4. ISSUE CONFIRMATIONS ("Still Here" Upvotes)
-- ============================================================
CREATE TABLE public.issue_confirmations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id   uuid NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issue_id, user_id)
);

-- ============================================================
-- 5. ISSUE UPDATES (Immutable Timeline / Audit Log)
-- ============================================================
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
```

### 3.3 Indexes

```sql
CREATE INDEX idx_profiles_role ON public.profiles (role);

CREATE INDEX idx_issues_status ON public.issues (status);
CREATE INDEX idx_issues_category ON public.issues (category);
CREATE INDEX idx_issues_reporter_id ON public.issues (reporter_id);
CREATE INDEX idx_issues_assigned_worker ON public.issues (assigned_worker_id);
CREATE INDEX idx_issues_created_at_desc ON public.issues (created_at DESC);
CREATE INDEX idx_issues_lat_lng ON public.issues (latitude, longitude);

CREATE INDEX idx_issue_confirmations_issue_id ON public.issue_confirmations (issue_id);
CREATE INDEX idx_issue_updates_issue_id_created ON public.issue_updates (issue_id, created_at ASC);
```

### 3.4 Functions, Triggers & Views

```sql
-- ------------------------------------------------------------
-- Helper: Inspect current user's role cleanly in triggers & RLS
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- ------------------------------------------------------------
-- A. Auto-create profile on Supabase Auth signup (always 'citizen')
-- ------------------------------------------------------------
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
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------
-- B. Compute base_priority_score & default impact_radius_m
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.compute_issue_defaults_and_priority()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  cat_weight integer;
  sev_points integer;
  conf_bonus integer;
BEGIN
  -- Default radius when inserting if caller did not specify a custom value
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

  -- Lifecycle timestamps & worker column-immutability guard
  IF TG_OP = 'UPDATE' THEN
    IF public.current_user_role() = 'worker' THEN
      -- Workers may only advance status and supply resolution proof/notes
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

-- ------------------------------------------------------------
-- C. Keep confirmations_count synced with issue_confirmations
-- ------------------------------------------------------------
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

  -- +1 accounts for the original reporter
  UPDATE public.issues
  SET confirmations_count = 1 + total_extra
  WHERE id = target_issue_id;

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_sync_confirmations
  AFTER INSERT OR DELETE ON public.issue_confirmations
  FOR EACH ROW EXECUTE FUNCTION public.sync_issue_confirmations_count();

-- ------------------------------------------------------------
-- D. Dynamic Priority View (adds real-time age escalation without cron)
--    Also exposes safe display names without exposing PII (email/phone)
-- ------------------------------------------------------------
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

-- Grant read access on the safe ranked view to anon & authenticated clients
GRANT SELECT ON public.issues_ranked TO anon, authenticated;
```

> **Note on PII Privacy:** Because `issues_ranked` runs with view-owner privileges (`security_invoker = false`) and joins only `full_name` and `department`, public map visitors and citizens can see who is assigned to a hazard without querying `profiles.email` or `profiles.phone` directly.

### 3.5 Row-Level Security (RLS) & Storage Policies

```sql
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

-- ISSUE UPDATES (Timeline)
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
```

#### Storage Bucket & Realtime Setup

```sql
-- Public-read bucket for citizen report photos & worker resolution proof photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'issue-photos',
  'issue-photos',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
);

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

-- Enable Realtime broadcasts
ALTER PUBLICATION supabase_realtime ADD TABLE public.issues, public.issue_updates;
```

---

## 4. Folder Structure

```text
roadwatch/
├── public/
│   └── favicon.svg
├── supabase/
│   ├── migrations/
│   │   ├── 001_enums_and_tables.sql        # Enums, profiles, issues, confirmations, updates, indexes
│   │   ├── 002_triggers_and_views.sql      # Auth signup trigger, priority scoring, confirmations sync, issues_ranked view
│   │   ├── 003_rls_and_storage.sql         # RLS policies, current_user_role(), issue-photos bucket policies
│   │   └── 004_realtime.sql                # Realtime publication setup
│   └── seed.sql                            # Sample issues across all 5 categories & statuses for demo/testing
├── src/
│   ├── main.jsx                            # App bootstrap + Leaflet CSS import
│   ├── App.jsx                             # React Router setup & layout wrapper
│   ├── index.css                           # Tailwind entry + custom Leaflet z-index/popup polish
│   ├── lib/
│   │   ├── supabaseClient.js               # Singleton Supabase client from VITE_ env vars
│   │   ├── constants.js                    # Categories, severities, statuses, colors, impact radii, priority weights
│   │   └── geo/
│   │       ├── turfHelpers.js              # Buffer polygons, route-hazard intersection, nearby duplicate check
│   │       ├── routingService.js           # OSRM/ORS route fetch, hazard scoring, bypass waypoint detour generation
│   │       └── geocodingService.js         # Nominatim forward & reverse geocoding (with debounce/caching)
│   ├── context/
│   │   └── AuthContext.jsx                 # Session state, profile fetch, signIn, signUp, signOut, role helpers
│   ├── hooks/
│   │   ├── useIssues.js                    # Query issues_ranked + Supabase Realtime subscription
│   │   ├── useIssueDetails.js              # Single issue timeline (issue_updates) + upvote/confirm toggle
│   │   ├── useWorkers.js                   # Worker roster + active assignment counts for Authority Dashboard
│   │   ├── usePublicStats.js               # Computed KPI metrics & Recharts datasets
│   │   └── useGeolocation.js               # Browser GPS coordinates + permission error handling
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.jsx                  # Role-aware nav links (Map, Stats, Report, My Reports, Authority, Worker)
│   │   │   ├── ProtectedRoute.jsx          # Role-guarded route wrapper
│   │   │   └── StatusBadge.jsx             # Consistent badges for category, severity, status, priority tier
│   │   ├── map/
│   │   │   ├── LiveIssueMap.jsx            # Leaflet map container, tile layer, category markers, hazard buffer toggle
│   │   │   ├── LocationPickerMap.jsx       # Click/drag pin selector for citizen reporting
│   │   │   ├── IssueMarkerPopup.jsx        # Marker popup with photo preview, confirmations, inspect button
│   │   │   ├── MapFilterBar.jsx            # Filter pills (category, status, severity, show hazard zones)
│   │   │   └── RouteLayer.jsx              # Draws primary vs. safe alternative polylines + hazard conflict callouts
│   │   ├── issues/
│   │   │   ├── ReportIssueForm.jsx         # Full submission form + duplicate proximity alert
│   │   │   ├── IssueDetailModal.jsx        # Full photo, before/after proof, timeline, "Still Here" confirm button
│   │   │   └── IssueCard.jsx               # Reusable summary card for lists
│   │   ├── routing/
│   │   │   ├── RoutePlannerPanel.jsx       # Origin/Destination picker + route comparison cards
│   │   │   └── HazardAlertBanner.jsx       # Explains avoided hazards & travel time/distance overhead
│   │   ├── authority/
│   │   │   ├── PriorityQueueTable.jsx      # Ranked table with score breakdown tooltip & quick actions
│   │   │   └── AssignWorkerModal.jsx       # Assign/reassign worker, override severity, or reject report
│   │   ├── worker/
│   │   │   ├── WorkerTaskCard.jsx          # Mobile-ready task card with Start Work & Open Maps navigation
│   │   │   └── ResolveTaskModal.jsx        # Resolution proof photo upload & completion notes
│   │   └── stats/
│   │       ├── KpiCards.jsx                # Total, Active, Resolved, Resolution Rate, Avg Resolution Time
│   │       ├── CategoryBarChart.jsx        # Recharts stacked/grouped bar chart by category
│   │       ├── TrendAreaChart.jsx          # Recharts 30-day reported vs. resolved area chart
│   │       └── ResolutionRateChart.jsx     # Recharts status distribution & avg resolution hours by category
│   ├── pages/
│   │   ├── HomeMapPage.jsx                 # Public landing view: Live Issue Map + collapsible ITS Route Planner
│   │   ├── StatsPage.jsx                   # Public Progress & Transparency Analytics page
│   │   ├── ReportIssuePage.jsx             # Citizen issue submission page
│   │   ├── MyReportsPage.jsx               # Citizen's personal reported issues & timelines
│   │   ├── AuthorityDashboardPage.jsx      # Split-view priority queue + map focus + worker assignment
│   │   ├── WorkerPanelPage.jsx             # Field worker assigned tasks & status workflow
│   │   ├── LoginPage.jsx                   # Sign In / Sign Up forms
│   │   └── NotFoundPage.jsx                # 404 fallback
│   └── utils/
│       ├── priorityScore.js                # Client-side priority breakdown formatter & tier labels
│       ├── formatters.js                   # Date/relative time, meters/km, minutes/hours formatting
│       └── imageUpload.js                  # Image validation, canvas compression, Supabase Storage upload
├── .env.example                            # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, optional VITE_ORS_API_KEY
├── index.html
├── package.json
├── vite.config.js
└── PROJECT_SPEC.md
```

---

## 5. Phase-Wise Build Plan

### Phase 1: Project Setup, Supabase Foundation & Role-Based Auth
**Goal:** Establish the application skeleton, database schema, security rules, and authentication flow.

- **Tasks:**
  1. Initialize Vite + React + Tailwind CSS project and install dependencies (`@supabase/supabase-js`, `react-router-dom`, `leaflet`, `react-leaflet`, `@turf/turf`, `recharts`, `lucide-react`).
  2. Configure `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (plus `.env.example`).
  3. Create Supabase project and run migrations `001`–`004` (tables, triggers, `issues_ranked` view, RLS policies, `issue-photos` bucket, Realtime publication).
  4. Create test user accounts in Supabase Auth and promote 1 `authority` and 2 `worker` profiles via SQL (`UPDATE public.profiles SET role = ...`), then load `seed.sql` for sample issues.
  5. Implement `lib/constants.js`, `lib/supabaseClient.js`, `context/AuthContext.jsx`, `LoginPage.jsx`, `Navbar.jsx`, and `ProtectedRoute.jsx`.
- **Verification Criteria:**
  - New user sign-up creates a `citizen` row in `public.profiles`.
  - Logging in as `citizen`, `authority`, or `worker` displays the respective role routes and blocks unauthorized route URLs.

---

### Phase 2: Live Issue Map & Citizen Reporting Workflow
**Goal:** Enable citizens to report hazards with location and photos, prevent duplicates, and broadcast issues in real time on the OpenStreetMap interface.

- **Tasks:**
  1. Build `hooks/useIssues.js` fetching from `issues_ranked` and subscribing to Supabase Realtime (`issues` table changes).
  2. Build `LiveIssueMap.jsx`, `MapFilterBar.jsx`, and `IssueMarkerPopup.jsx` with custom category icons and status badges.
  3. Build `useGeolocation.js`, `geocodingService.js` (Nominatim reverse geocoding), and `LocationPickerMap.jsx`.
  4. Build `imageUpload.js` (MIME/size validation + client compression + upload to `issue-photos/{user_id}/...`) and `ReportIssueForm.jsx`.
  5. Integrate `turf.distance` in `turfHelpers.js` to warn citizens when an open issue of the same category exists within 50 m and offer one-click confirmation (`issue_confirmations`).
  6. Build `IssueDetailModal.jsx` (with timeline from `issue_updates` + confirm button) and `MyReportsPage.jsx`.
- **Verification Criteria:**
  - Citizen submits a report with GPS pin + photo → new marker appears on a second open browser tab automatically via Realtime.
  - Submitting near an existing same-category issue detects proximity and increments `confirmations_count` + `base_priority_score` upon confirmation.

---

### Phase 3: Smart ITS Alternative Route Suggestions (`turf.js` + Leaflet)
**Goal:** Deliver intelligent route planning that detects road hazards along candidate paths and visualizes safe bypass routes.

- **Tasks:**
  1. Implement `turfHelpers.js`:
     - Build GeoJSON hazard buffer polygons from active issues using `turf.buffer` and each issue's `impact_radius_m`.
     - Implement route-vs-hazard intersection checks (`turf.booleanIntersects`, `turf.lineIntersect`) returning the exact intersecting issue IDs.
     - Implement perpendicular detour waypoint generator (`turf.bearing`, `turf.destination`) around blocking hazard clusters.
  2. Implement `routingService.js`:
     - Query OSRM (`alternatives=3`, `geometries=geojson`) for candidate routes between origin and destination.
     - Score candidates by hazard count; if all default routes intersect active hazards, generate bypass waypoint(s) outside the hazard buffer and request a clean detour route (with optional OpenRouteService `avoid_polygons` support if `VITE_ORS_API_KEY` is provided).
  3. Build `RoutePlannerPanel.jsx`, `HazardAlertBanner.jsx`, and `RouteLayer.jsx` integrated into `HomeMapPage.jsx`.
  4. Toggleable hazard buffer circles on the map so users visually understand why a route was flagged and rerouted.
- **Verification Criteria:**
  - Planning a route across a road containing an active `fallen_tree` or `accident` flags the direct route as hazardous (red/dashed), highlights the avoided issue(s), and renders a clear bypass polyline (emerald/solid) with distance and ETA comparison.

---

### Phase 4: Authority Priority Dashboard & Worker Field Panel
**Goal:** Complete the municipal dispatch and field execution loop.

- **Tasks:**
  1. Build `utils/priorityScore.js` and `hooks/useWorkers.js` (lists `worker` profiles with active assigned task counts).
  2. Build `AuthorityDashboardPage.jsx`, `PriorityQueueTable.jsx`, and `AssignWorkerModal.jsx`:
     - Display `issues_ranked` sorted by `effective_priority_score`.
     - Synchronize table row selection with map focus.
     - Support worker assignment/reassignment, severity override, and invalid report rejection (appending entries to `issue_updates`).
  3. Build `WorkerPanelPage.jsx`, `WorkerTaskCard.jsx`, and `ResolveTaskModal.jsx`:
     - Show tasks filtered by `assigned_worker_id = currentUser.id`.
     - Allow `assigned` → `in_progress` and `in_progress` → `resolved` transitions with resolution proof photo upload and field notes.
- **Verification Criteria:**
  - Authority assigns a top-priority issue to a worker → worker sees it immediately in Worker Panel → worker marks `in_progress`, then `resolved` with proof photo → issue turns resolved on Live Map, citizen sees proof photo in My Reports, and ITS routing stops avoiding that location.

---

### Phase 5: Public Progress Stats (Recharts), Polish & Deployment
**Goal:** Add public accountability analytics, harden edge cases, and deploy the complete minor project.

- **Tasks:**
  1. Build `hooks/usePublicStats.js`, `KpiCards.jsx`, `CategoryBarChart.jsx`, `TrendAreaChart.jsx`, `ResolutionRateChart.jsx`, and `StatsPage.jsx`.
  2. Audit UX edge cases: empty states, skeleton loaders, API rate-limit fallbacks (Nominatim/OSRM graceful error messages), mobile responsiveness for citizen reporting and worker panel.
  3. Run end-to-end QA across all 4 perspectives (Public, Citizen, Authority, Worker) and verify RLS blocks unauthorized mutations (e.g., citizen attempting to assign workers or update another user's report).
  4. Deploy to Vercel or Netlify with Supabase production environment variables and configure Supabase Auth redirect URLs.
- **Verification Criteria:**
  - All Recharts visualizations render responsively and update when issues are reported or resolved.
  - End-to-end demo flow passes cleanly without console errors or RLS bypasses.

---

## 6. Environment Variables & External Service Notes

```env
# .env.example
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key

# Optional: OpenRouteService API key for native avoid_polygons routing (falls back to OSRM + turf.js detour waypoints if omitted)
VITE_ORS_API_KEY=
```

- **OpenStreetMap & Nominatim:** Debounce search queries (≥ 500 ms) and cache reverse-geocoding lookups in memory to stay within public Nominatim fair-use guidelines.
- **OSRM Public Router vs. ORS:** Using OSRM (`router.project-osrm.org`) + `turf.js` waypoint rerouting works out-of-the-box with zero API keys; adding `VITE_ORS_API_KEY` gives an extra production-grade `avoid_polygons` option during live demonstrations.

---

## 7. Explicit Scope Boundaries (Minor Project Scope)

To keep delivery focused and reliable within a college minor project timeline, the following are intentionally **out of scope**:
- Automated computer-vision pothole detection from dashcam video streams.
- Native Android/iOS binaries (addressed via responsive mobile-first web design).
- Real-time GPS breadcrumb streaming of municipal vehicles.
- In-app push notifications via FCM/SMS gateways (live UI updates are handled via Supabase Realtime).
