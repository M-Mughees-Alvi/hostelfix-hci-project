-- ============================================================================
-- HostelFix: Visual Complaint and Repair Tracking System
-- PostgreSQL / Supabase Complete Database Schema, Functions & Triggers
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Sequence for Human-Readable Ticket Codes (HF-105, HF-106, ...)
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.complaint_ticket_seq
  START WITH 105
  INCREMENT BY 1
  MINVALUE 100
  NO MAXVALUE
  CACHE 1;

-- ----------------------------------------------------------------------------
-- 2. Core Structural & User Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.buildings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.floors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id UUID NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  floor_number INTEGER NOT NULL CHECK (floor_number >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (building_id, floor_number),
  UNIQUE (building_id, name)
);

CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id UUID NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  floor_id UUID NOT NULL REFERENCES public.floors(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  room_type TEXT NOT NULL DEFAULT 'Student room'
    CHECK (room_type IN ('Student room', 'Common area')),
  capacity INTEGER NOT NULL DEFAULT 3 CHECK (capacity >= 0),
  status TEXT NOT NULL DEFAULT 'Active'
    CHECK (status IN ('Active', 'Maintenance')),
  map_col INTEGER NOT NULL DEFAULT 1,
  map_row INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (building_id, floor_id, name)
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  registration_id TEXT UNIQUE,
  phone TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'student'
    CHECK (role IN ('student', 'technician', 'warden', 'admin')),
  building_id UUID REFERENCES public.buildings(id) ON DELETE SET NULL,
  floor_id UUID REFERENCES public.floors(id) ON DELETE SET NULL,
  room_id UUID REFERENCES public.rooms(id) ON DELETE SET NULL,
  bed_label TEXT DEFAULT '',
  language_pref TEXT NOT NULL DEFAULT 'en'
    CHECK (language_pref IN ('en', 'ur')),
  notification_pref TEXT NOT NULL DEFAULT 'In-app and email'
    CHECK (notification_pref IN ('In-app and email', 'In-app only', 'Muted')),
  avatar_initials TEXT NOT NULL DEFAULT 'HF',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.technician_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  specialty TEXT NOT NULL DEFAULT 'Plumbing'
    CHECK (specialty IN ('Plumbing', 'Electrical', 'Carpentry', 'Cleaning', 'AC / Fan', 'IT Support', 'General')),
  service_location TEXT NOT NULL DEFAULT 'Maintenance Office A',
  availability TEXT NOT NULL DEFAULT 'Available'
    CHECK (availability IN ('Available', 'Busy', 'Off duty')),
  shift_start TEXT NOT NULL DEFAULT '09:00',
  shift_end TEXT NOT NULL DEFAULT '17:00',
  availability_note TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.maintenance_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_name TEXT NOT NULL UNIQUE,
  specialty TEXT NOT NULL,
  hours TEXT NOT NULL,
  office_location TEXT NOT NULL,
  availability TEXT NOT NULL DEFAULT 'Available'
    CHECK (availability IN ('Available', 'Busy', 'Off duty')),
  sort_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. Complaints, 5-Stage Timeline, Feedback & Notifications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code TEXT NOT NULL UNIQUE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  building_id UUID NOT NULL REFERENCES public.buildings(id) ON DELETE RESTRICT,
  floor_id UUID NOT NULL REFERENCES public.floors(id) ON DELETE RESTRICT,
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE RESTRICT,
  location_label TEXT NOT NULL,
  category TEXT NOT NULL
    CHECK (category IN ('Water', 'Electricity', 'Furniture', 'Cleaning', 'AC / Fan', 'Internet', 'Other / Not listed')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  priority TEXT NOT NULL DEFAULT 'Normal'
    CHECK (priority IN ('Low', 'Normal', 'High', 'Urgent')),
  status TEXT NOT NULL DEFAULT 'Reported'
    CHECK (status IN ('Reported', 'Assigned', 'Technician on the way', 'Under repair', 'Fixed')),
  assigned_technician_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  eta_text TEXT DEFAULT '',
  photo_urls TEXT[] NOT NULL DEFAULT '{}',
  repair_notes TEXT DEFAULT '',
  completion_photo_urls TEXT[] NOT NULL DEFAULT '{}',
  client_offline_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  assigned_at TIMESTAMPTZ,
  on_way_at TIMESTAMPTZ,
  repair_started_at TIMESTAMPTZ,
  fixed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_complaints_student ON public.complaints(student_id);
CREATE INDEX IF NOT EXISTS idx_complaints_technician ON public.complaints(assigned_technician_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_building_room ON public.complaints(building_id, room_id);
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON public.complaints(created_at DESC);

CREATE TABLE IF NOT EXISTS public.complaint_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  stage TEXT NOT NULL
    CHECK (stage IN ('Reported', 'Assigned', 'Technician on the way', 'Under repair', 'Fixed')),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_timeline_complaint ON public.complaint_timeline(complaint_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.complaint_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL UNIQUE REFERENCES public.complaints(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT DEFAULT '' CHECK (char_length(comment) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE,
  type_label TEXT NOT NULL DEFAULT 'Reported'
    CHECK (type_label IN ('Reported', 'Assigned', 'Technician on the way', 'Under repair', 'Fixed', 'System')),
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. Helper & Server-Side Validation Functions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.compute_initials(full_name TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT upper(
    coalesce(
      nullif(
        string_agg(substr(part, 1, 1), ''),
        ''
      ),
      'HF'
    )
  )
  FROM (
    SELECT unnest(string_to_array(trim(coalesce(full_name, 'HF')), ' ')) AS part
    LIMIT 2
  ) parts;
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- Automatically set ticket_code & updated_at before insert on complaints
CREATE OR REPLACE FUNCTION public.handle_complaint_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seq BIGINT;
  v_building_name TEXT;
  v_room_name TEXT;
BEGIN
  IF NEW.ticket_code IS NULL OR btrim(NEW.ticket_code) = '' THEN
    v_seq := nextval('public.complaint_ticket_seq');
    NEW.ticket_code := 'HF-' || LPAD(v_seq::TEXT, 3, '0');
  END IF;

  IF NEW.location_label IS NULL OR btrim(NEW.location_label) = '' THEN
    SELECT name INTO v_building_name FROM public.buildings WHERE id = NEW.building_id;
    SELECT name INTO v_room_name FROM public.rooms WHERE id = NEW.room_id;
    NEW.location_label := coalesce(v_building_name, 'Hostel') || ' . ' || coalesce(v_room_name, 'Room');
  END IF;

  IF NEW.title IS NULL OR btrim(NEW.title) = '' THEN
    NEW.title := NEW.category || ' issue';
  END IF;

  IF array_length(NEW.photo_urls, 1) > 3 THEN
    RAISE EXCEPTION 'A complaint can include at most 3 photos.';
  END IF;

  NEW.status := 'Reported';
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_complaint_before_insert ON public.complaints;
CREATE TRIGGER trg_complaint_before_insert
  BEFORE INSERT ON public.complaints
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_complaint_before_insert();

-- Create initial timeline event + notify wardens when a complaint is filed
CREATE OR REPLACE FUNCTION public.handle_complaint_after_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_name TEXT;
  v_room_name TEXT;
  v_warden RECORD;
BEGIN
  SELECT full_name INTO v_student_name FROM public.profiles WHERE id = NEW.student_id;
  SELECT name INTO v_room_name FROM public.rooms WHERE id = NEW.room_id;

  INSERT INTO public.complaint_timeline (complaint_id, actor_id, stage, message, created_at)
  VALUES (
    NEW.id,
    NEW.student_id,
    'Reported',
    'Complaint reported by ' || coalesce(v_student_name, 'Resident') || ' (' || coalesce(v_room_name, NEW.location_label) || ')',
    NEW.created_at
  );

  INSERT INTO public.notifications (user_id, complaint_id, type_label, message)
  VALUES (
    NEW.student_id,
    NEW.id,
    'Reported',
    'Ticket ' || NEW.ticket_code || ' submitted and awaiting warden review.'
  );

  FOR v_warden IN SELECT id FROM public.profiles WHERE role = 'warden' AND is_active = true LOOP
    INSERT INTO public.notifications (user_id, complaint_id, type_label, message)
    VALUES (
      v_warden.id,
      NEW.id,
      'Reported',
      'New complaint ' || NEW.ticket_code || ' (' || NEW.category || ') at ' || NEW.location_label
    );
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_complaint_after_insert ON public.complaints;
CREATE TRIGGER trg_complaint_after_insert
  AFTER INSERT ON public.complaints
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_complaint_after_insert();

-- Validate 5-stage transitions server-side and set stage timestamps
CREATE OR REPLACE FUNCTION public.handle_complaint_before_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status = 'Reported' AND NEW.status <> 'Assigned' THEN
      RAISE EXCEPTION 'Invalid stage transition from % to %', OLD.status, NEW.status;
    ELSIF OLD.status = 'Assigned' AND NEW.status NOT IN ('Technician on the way', 'Assigned') THEN
      RAISE EXCEPTION 'Invalid stage transition from % to %', OLD.status, NEW.status;
    ELSIF OLD.status = 'Technician on the way' AND NEW.status <> 'Under repair' THEN
      RAISE EXCEPTION 'Invalid stage transition from % to %', OLD.status, NEW.status;
    ELSIF OLD.status = 'Under repair' AND NEW.status <> 'Fixed' THEN
      RAISE EXCEPTION 'Invalid stage transition from % to %', OLD.status, NEW.status;
    ELSIF OLD.status = 'Fixed' THEN
      RAISE EXCEPTION 'Completed ticket cannot change status';
    END IF;

    IF NEW.status = 'Assigned' THEN
      NEW.assigned_at := coalesce(NEW.assigned_at, now());
    ELSIF NEW.status = 'Technician on the way' THEN
      NEW.on_way_at := coalesce(NEW.on_way_at, now());
      NEW.eta_text := coalesce(nullif(NEW.eta_text, ''), 'ETA 15-20 min');
    ELSIF NEW.status = 'Under repair' THEN
      NEW.repair_started_at := coalesce(NEW.repair_started_at, now());
    ELSIF NEW.status = 'Fixed' THEN
      NEW.fixed_at := coalesce(NEW.fixed_at, now());
    END IF;
  END IF;

  IF array_length(NEW.completion_photo_urls, 1) > 3 THEN
    RAISE EXCEPTION 'At most 3 completion photos allowed.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_complaint_before_update ON public.complaints;
CREATE TRIGGER trg_complaint_before_update
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_complaint_before_update();

-- Auto-create profile when a new Supabase Auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT;
  v_role TEXT;
BEGIN
  v_name := coalesce(nullif(NEW.raw_user_meta_data ->> 'full_name', ''), split_part(NEW.email, '@', 1));
  v_role := coalesce(nullif(NEW.raw_user_meta_data ->> 'role', ''), 'student');
  IF v_role NOT IN ('student', 'technician', 'warden', 'admin') THEN
    v_role := 'student';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, registration_id, phone, role, avatar_initials)
  VALUES (
    NEW.id,
    v_name,
    NEW.email,
    nullif(NEW.raw_user_meta_data ->> 'registration_id', ''),
    coalesce(NEW.raw_user_meta_data ->> 'phone', ''),
    v_role,
    public.compute_initials(v_name)
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_role = 'technician' THEN
    INSERT INTO public.technician_profiles (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- 5. Transactional RPC Endpoints (Server-Side Validation & Notifications)
-- ----------------------------------------------------------------------------

-- Warden / Admin: Assign Technician to Complaint
CREATE OR REPLACE FUNCTION public.assign_technician_to_complaint(
  p_complaint_id UUID,
  p_technician_id UUID,
  p_priority TEXT DEFAULT NULL
)
RETURNS public.complaints
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_complaint public.complaints;
  v_tech_name TEXT;
  v_tech_specialty TEXT;
BEGIN
  v_role := public.current_user_role();
  IF v_role NOT IN ('warden', 'admin') THEN
    RAISE EXCEPTION 'Only wardens or administrators can assign technicians.';
  END IF;

  SELECT p.full_name, tp.specialty
    INTO v_tech_name, v_tech_specialty
  FROM public.profiles p
  LEFT JOIN public.technician_profiles tp ON tp.user_id = p.id
  WHERE p.id = p_technician_id AND p.role = 'technician' AND p.is_active = true;

  IF v_tech_name IS NULL THEN
    RAISE EXCEPTION 'Selected user is not an active technician.';
  END IF;

  UPDATE public.complaints
  SET
    assigned_technician_id = p_technician_id,
    priority = coalesce(p_priority, priority),
    status = CASE WHEN status = 'Reported' THEN 'Assigned' ELSE status END,
    assigned_at = coalesce(assigned_at, now())
  WHERE id = p_complaint_id
  RETURNING * INTO v_complaint;

  IF v_complaint.id IS NULL THEN
    RAISE EXCEPTION 'Complaint not found.';
  END IF;

  INSERT INTO public.complaint_timeline (complaint_id, actor_id, stage, message)
  VALUES (
    v_complaint.id,
    auth.uid(),
    'Assigned',
    'Your complaint has been assigned to ' || v_tech_name || ' (' || coalesce(v_tech_specialty, 'Maintenance') || ').'
  );

  INSERT INTO public.notifications (user_id, complaint_id, type_label, message)
  VALUES
    (v_complaint.student_id, v_complaint.id, 'Assigned', 'Technician ' || v_tech_name || ' assigned to ' || v_complaint.ticket_code),
    (p_technician_id, v_complaint.id, 'Assigned', 'New job ' || v_complaint.ticket_code || ' assigned at ' || v_complaint.location_label);

  RETURN v_complaint;
END;
$$;

-- Technician: One-Tap Stage Transition
CREATE OR REPLACE FUNCTION public.advance_complaint_stage(
  p_complaint_id UUID,
  p_next_stage TEXT,
  p_repair_notes TEXT DEFAULT NULL,
  p_completion_photos TEXT[] DEFAULT NULL
)
RETURNS public.complaints
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_complaint public.complaints;
  v_tech_name TEXT;
  v_msg TEXT;
BEGIN
  v_role := public.current_user_role();
  SELECT * INTO v_complaint FROM public.complaints WHERE id = p_complaint_id;

  IF v_complaint.id IS NULL THEN
    RAISE EXCEPTION 'Complaint not found.';
  END IF;

  IF v_role NOT IN ('technician', 'admin') THEN
    RAISE EXCEPTION 'Only technicians can update repair stages.';
  END IF;

  IF v_role = 'technician' AND v_complaint.assigned_technician_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'You are not assigned to this job.';
  END IF;

  UPDATE public.complaints
  SET
    status = p_next_stage,
    repair_notes = coalesce(p_repair_notes, repair_notes),
    completion_photo_urls = coalesce(p_completion_photos, completion_photo_urls)
  WHERE id = p_complaint_id
  RETURNING * INTO v_complaint;

  SELECT full_name INTO v_tech_name FROM public.profiles WHERE id = auth.uid();

  v_msg := CASE p_next_stage
    WHEN 'Technician on the way' THEN coalesce(v_tech_name, 'Technician') || ' is on the way to ' || v_complaint.location_label || '.'
    WHEN 'Under repair' THEN coalesce(v_tech_name, 'Technician') || ' has started the repair.'
    WHEN 'Fixed' THEN 'Your complaint ' || v_complaint.ticket_code || ' was marked as fixed.'
    ELSE 'Status updated to ' || p_next_stage
  END;

  INSERT INTO public.complaint_timeline (complaint_id, actor_id, stage, message)
  VALUES (v_complaint.id, auth.uid(), p_next_stage, v_msg);

  INSERT INTO public.notifications (user_id, complaint_id, type_label, message)
  VALUES (v_complaint.student_id, v_complaint.id, p_next_stage, v_msg);

  RETURN v_complaint;
END;
$$;

-- Lookup email by Registration ID (allows FR-14 roll number login)
CREATE OR REPLACE FUNCTION public.resolve_login_email(p_identifier TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email
  FROM public.profiles
  WHERE lower(email) = lower(btrim(p_identifier))
     OR lower(registration_id) = lower(btrim(p_identifier))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.resolve_login_email(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.assign_technician_to_complaint(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.advance_complaint_stage(UUID, TEXT, TEXT, TEXT[]) TO authenticated;

-- Admin: Permanently delete a user from auth.users (cascades to profiles & related records)
CREATE OR REPLACE FUNCTION public.admin_delete_user(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT;
BEGIN
  v_role := public.current_user_role();
  IF v_role <> 'admin' THEN
    RAISE EXCEPTION 'Only administrators can delete user accounts.';
  END IF;

  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot delete your own active administrator account.';
  END IF;

  DELETE FROM auth.users WHERE id = p_user_id;
  IF NOT FOUND THEN
    DELETE FROM public.profiles WHERE id = p_user_id;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_delete_user(UUID) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. Storage Bucket for Complaint & Repair Photos
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('complaint-photos', 'complaint-photos', true)
ON CONFLICT (id) DO NOTHING;
