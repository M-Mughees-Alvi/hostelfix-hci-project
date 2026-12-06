# HostelFix: Visual Complaint and Repair Tracking System

**Applied Human–Computer Interaction (CS3014) - Phase 4 Working Application**  
Department of Computer Science, FAST-NUCES

## Team & Contributions
| Roll Number | Name | Section | Contribution |
|---|---|---|---|
| 24F-0717 | Mughees Alvi | BSCS-5D | Group Leader; UI/UX Design System, Light & Dark Themes, Student & Public Screens |
| 24F-0552 | Faraz | BSCS-5D | Supabase PostgreSQL Schema, RLS Policies, RPC Transitions, Technician & Admin Flows |
| 24F-0687 | Sameer Laeeq | BSCS-5D | Warden Queue, Heat-Map & Analytics, Validation, Offline Sync & QA |

---

## Tech Stack
- **Frontend:** React 19 (`.jsx`), React Router v7, Plain CSS (`tokens.css`, `global.css`, `components.css` using Grid/Flexbox & relative units), `lucide-react`
- **Backend & Database:** Supabase Auth, PostgreSQL, Row-Level Security (RLS), PL/pgSQL RPC functions (`assign_technician_to_complaint`, `advance_complaint_stage`, `resolve_login_email`), and Supabase Storage (`complaint-photos` bucket)

---

## Setup & Installation

### 1. Install Frontend Dependencies
```bash
npm install
```

### 2. Configure Supabase Database
1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and run the three scripts in order:
   1. `supabase/schema.sql` - Tables, sequence (`HF-105+`), triggers, RPC functions, and storage bucket
   2. `supabase/rls.sql` - Row-Level Security policies for Student, Technician, Warden, Admin, and Storage
   3. `supabase/seed.sql` - Sample buildings (`Hostel A`, `Hostel B`, `Hostel C`), floors, rooms, services, demo accounts, and complaints (`HF-104`, `HF-103`, etc.)

### 3. Add Environment Variables
Copy `.env.example` to `.env` and fill in your Supabase project URL and anonymous key:
```bash
cp .env.example .env
```
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 4. Run Locally
```bash
npm run dev
```
Open `http://localhost:5173`.

---

## Seeded Test Logins
All seeded demo accounts use the password **`HostelFix@2026`** (students can also sign in using their Roll Number, e.g. `24F-0717`):

| Role | Email | Registration / Staff ID | Workspace |
|---|---|---|---|
| **Student** | `student@hostelfix.edu` | `24F-0717` | `/student` |
| **Technician** | `tech@hostelfix.edu` | `TECH-101` | `/technician` |
| **Warden** | `warden@hostelfix.edu` | `WRD-001` | `/warden` |
| **Administrator** | `admin@hostelfix.edu` | `ADM-001` | `/admin` |

---

## Implemented Screens & Features (25/25 Figma Screens + Light & Dark Themes)
- **Public & Auth:** `HomePage`, `LoginPage` (email or roll number login, password visibility toggle, remember me, student registration, password reset)
- **Student Workspace:** `StudentDashboard`, `ReportComplaint` (preselected room + interactive floor map + 7 category icons + up to 3 photo uploads + offline queueing), `MyComplaints`, `ComplaintTracker` (5-stage visual progress tracker, cancel confirmation, photo lightbox), `ResolutionFeedback` (1–5 star rating + comment), `HelpDesk` (services + technician availability)
- **Technician Workspace:** `TechnicianDashboard`, `JobDetails` (single-tap `On my way` -> `Start repair` -> `Mark fixed` with confirmation dialogs & offline queueing), `RepairCompletion` (notes + completion photos + confirmation checkbox), `MyAvailability`
- **Warden Workspace:** `WardenDashboard`, `ComplaintQueue` (chips, search, filters, CSV export), `WardenComplaintDetails` (priority control + timeline), `TechnicianAssignment` (specialty/availability filter + workload table), `MonitoringAnalytics` (interactive room heat-map + category/status charts)
- **Administrator Workspace:** `AdminDashboard`, `ManageBuildingsFloors`, `ManageRoomsAreas`, `RoomOccupancy`, `ManageUsersRoles`, `TechnicianProfiles`
- **Shared Workspace:** `NotificationsPage`, `ProfilePage` (Light/Dark theme toggle, English / Urdu `اردو` language switcher, password update, sign out confirmation)
