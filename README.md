# RoadWatch

**Smart Road Issue Reporting, Hazard-Aware Routing & Municipal Dispatch Platform for Intelligent Transportation Systems (ITS)**

---

## Problem Statement

Urban commuters and municipal road authorities lack a unified, real-time feedback loop for road hazards such as potholes, fallen trees, waterlogging, accidents, and construction blockades. Traditional complaint portals are slow, lack spatial awareness for commuters on the road, and provide limited public visibility into how issues are prioritized and resolved.

**RoadWatch** bridges this gap by combining crowdsourced hazard reporting, real-time interactive mapping, spatial hazard-avoiding route suggestions (`turf.js`), priority-ranked municipal dispatch, and public resolution analytics.

---

## Features by Role

### Public (Unauthenticated)
- **Live Issue Map:** Interactive OpenStreetMap view with category-coded markers, filters (category, status, severity, area search), hazard impact buffer zones, and real-time updates via Supabase Realtime.
- **ITS Safe Route Planner:** Origin/destination search, GPS origin, or map-pin selection; evaluates candidate routes against active hazard buffers (`turf.buffer` + `turf.booleanIntersects`) and suggests hazard-avoiding detour routes.
- **Public Progress Stats:** Live KPIs (Total Reports, Active Hazards, Resolved Issues, Resolution Rate, Avg Resolution Time), Recharts visualizations, and a Recently Resolved Hazards showcase.

### Citizen
- **Report Road Issues:** Submit hazards (`pothole`, `fallen_tree`, `waterlogging`, `accident`, `construction`) with GPS/map pin, reverse-geocoded address, severity, and photo evidence.
- **Duplicate Prevention & Confirmation:** Detects open same-category issues within 50 m (`turf.distance`) and lets citizens confirm ("Still Here") existing reports to boost priority.
- **My Reports:** Track submitted issues, live status timelines, assigned crews, and resolution proof photos.

### Authority
- **Priority-Ranked Queue:** Issues ordered by `effective_priority_score` (combining category weight, severity, community confirmations, and unresolved age).
- **Dispatch & Triage:** View field worker workload and availability, assign/reassign workers (with confirmation), override severity, and reject invalid reports with a mandatory reason.

### Worker
- **Field Task Panel:** Mobile-friendly list of tasks assigned to the logged-in worker, availability toggle, and Google Maps navigation shortcut.
- **Status & Proof Workflow:** Advance tasks (`assigned` → `in_progress` → `resolved`) and upload mandatory resolution proof photos and completion notes.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Lucide Icons
- **Backend / BaaS:** Supabase (PostgreSQL, Auth, Storage, Realtime, Row-Level Security)
- **Mapping & Geospatial:** Leaflet (`react-leaflet`), OpenStreetMap, Nominatim, OSRM (with optional OpenRouteService `avoid_polygons`), `turf.js` (`@turf/turf`)
- **Analytics:** Recharts

---

## Architecture

```mermaid
flowchart LR
  User["Browser Client (React + Vite + Tailwind)"]
  Map["Leaflet + OpenStreetMap + turf.js"]
  Routing["OSRM / Optional OpenRouteService + Nominatim"]
  SupaAuth["Supabase Auth + RLS"]
  SupaDB["Supabase Postgres (issues_ranked, profiles, issue_updates)"]
  SupaStore["Supabase Storage (issue-photos)"]
  SupaRT["Supabase Realtime"]

  User --> Map
  Map --> Routing
  User --> SupaAuth
  User --> SupaDB
  User --> SupaStore
  SupaDB --> SupaRT
  SupaRT --> User
```

---

## Setup Steps

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd ROADWATCH
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```
   *(On Windows PowerShell if `npm.ps1` is blocked by execution policy, use `npm.cmd install`.)*

3. **Configure environment variables:**
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Open `.env` and fill in your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (your Supabase project URL and publishable anon key from **Supabase Dashboard → Project Settings → API**).

4. **Set up the Supabase database:**
   - Open **Supabase Dashboard → SQL Editor → New query**.
   - Paste and run `supabase/setup_all.sql` to create tables, triggers, views, RLS policies, storage bucket policies, and Realtime publication.
   - Open `supabase/update_signup_role_codes.sql`, replace the two placeholder access codes with your own private codes, and run it in the **SQL Editor**.

5. **Start the development server:**
   ```bash
   npm run dev
   ```
   *(Or `npm.cmd run dev` on Windows PowerShell.)*

---

## Role-Based Signup via Access Codes

- On `/login` (**Sign Up**), users select **Citizen** (default), **Worker**, or **Authority**.
- Selecting **Worker** or **Authority** requires an **Access Code**.
- Access codes are **validated on the server** inside the PostgreSQL `handle_new_user()` trigger (`raw_user_meta_data`). If a code is missing or invalid, the database automatically falls back to `citizen`.

---

## Limitations & Future Scope

- **Simulated Authority Workflow:** The Authority Dashboard is a college minor-project simulation and is **not integrated with real government or municipal traffic systems**.
- **Out of Scope:** Push/SMS notifications (live UI updates use Supabase Realtime instead), native mobile apps, and automated dashcam computer-vision detection.
- **Future Scope:** Production deployment on Vercel/Netlify, automated ward-level geofencing, and historical hotspot heatmaps.

---

## Screenshots

- `[Live Issue Map & ITS Route Planner Screenshot Placeholder]`
- `[Citizen Report Issue Form Screenshot Placeholder]`
- `[Authority Priority Dashboard Screenshot Placeholder]`
- `[Worker Field Panel Screenshot Placeholder]`
- `[Public Progress Stats (Recharts) Screenshot Placeholder]`

