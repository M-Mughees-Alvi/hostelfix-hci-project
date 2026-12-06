-- ============================================================================
-- HostelFix: Row-Level Security (RLS) Policies & Role Grants
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

ALTER TABLE public.buildings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.floors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technician_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Buildings, Floors, Rooms & Maintenance Services (Read for all authenticated, Write for Admin)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "buildings_read_all" ON public.buildings;
CREATE POLICY "buildings_read_all" ON public.buildings
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "buildings_admin_write" ON public.buildings;
CREATE POLICY "buildings_admin_write" ON public.buildings
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "floors_read_all" ON public.floors;
CREATE POLICY "floors_read_all" ON public.floors
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "floors_admin_write" ON public.floors;
CREATE POLICY "floors_admin_write" ON public.floors
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "rooms_read_all" ON public.rooms;
CREATE POLICY "rooms_read_all" ON public.rooms
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "rooms_admin_write" ON public.rooms;
CREATE POLICY "rooms_admin_write" ON public.rooms
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "services_read_all" ON public.maintenance_services;
CREATE POLICY "services_read_all" ON public.maintenance_services
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "services_admin_write" ON public.maintenance_services;
CREATE POLICY "services_admin_write" ON public.maintenance_services
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- ----------------------------------------------------------------------------
-- Profiles & Technician Profiles
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_read_authenticated" ON public.profiles;
CREATE POLICY "profiles_read_authenticated" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.current_user_role() IN ('warden', 'admin', 'technician')
    OR role = 'technician'
  );

DROP POLICY IF EXISTS "profiles_update_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_self_or_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.current_user_role() = 'admin')
  WITH CHECK (
    (id = auth.uid() AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()))
    OR public.current_user_role() = 'admin'
  );

DROP POLICY IF EXISTS "profiles_admin_insert" ON public.profiles;
CREATE POLICY "profiles_admin_insert" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() = 'admin' OR id = auth.uid());

DROP POLICY IF EXISTS "profiles_admin_delete" ON public.profiles;
CREATE POLICY "profiles_admin_delete" ON public.profiles
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "tech_profiles_read_all" ON public.technician_profiles;
CREATE POLICY "tech_profiles_read_all" ON public.technician_profiles
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "tech_profiles_update_self_or_admin" ON public.technician_profiles;
CREATE POLICY "tech_profiles_update_self_or_admin" ON public.technician_profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.current_user_role() = 'admin')
  WITH CHECK (user_id = auth.uid() OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "tech_profiles_admin_write" ON public.technician_profiles;
CREATE POLICY "tech_profiles_admin_write" ON public.technician_profiles
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "tech_profiles_admin_delete" ON public.technician_profiles;
CREATE POLICY "tech_profiles_admin_delete" ON public.technician_profiles
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- ----------------------------------------------------------------------------
-- Complaints
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "complaints_select_by_role" ON public.complaints;
CREATE POLICY "complaints_select_by_role" ON public.complaints
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR assigned_technician_id = auth.uid()
    OR public.current_user_role() IN ('warden', 'admin')
  );

DROP POLICY IF EXISTS "complaints_insert_student_or_staff" ON public.complaints;
CREATE POLICY "complaints_insert_student_or_staff" ON public.complaints
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    OR public.current_user_role() IN ('warden', 'admin')
  );

DROP POLICY IF EXISTS "complaints_update_staff" ON public.complaints;
CREATE POLICY "complaints_update_staff" ON public.complaints
  FOR UPDATE TO authenticated
  USING (
    assigned_technician_id = auth.uid()
    OR public.current_user_role() IN ('warden', 'admin')
  )
  WITH CHECK (
    assigned_technician_id = auth.uid()
    OR public.current_user_role() IN ('warden', 'admin')
  );

DROP POLICY IF EXISTS "complaints_delete_student_reported_or_admin" ON public.complaints;
CREATE POLICY "complaints_delete_student_reported_or_admin" ON public.complaints
  FOR DELETE TO authenticated
  USING (
    (student_id = auth.uid() AND status = 'Reported')
    OR public.current_user_role() = 'admin'
  );

-- ----------------------------------------------------------------------------
-- Complaint Timeline
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "timeline_select_by_complaint_access" ON public.complaint_timeline;
CREATE POLICY "timeline_select_by_complaint_access" ON public.complaint_timeline
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id
        AND (
          c.student_id = auth.uid()
          OR c.assigned_technician_id = auth.uid()
          OR public.current_user_role() IN ('warden', 'admin')
        )
    )
  );

DROP POLICY IF EXISTS "timeline_insert_staff" ON public.complaint_timeline;
CREATE POLICY "timeline_insert_staff" ON public.complaint_timeline
  FOR INSERT TO authenticated
  WITH CHECK (
    actor_id = auth.uid()
    AND public.current_user_role() IN ('technician', 'warden', 'admin')
  );

-- ----------------------------------------------------------------------------
-- Complaint Feedback
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "feedback_select_all_scoped" ON public.complaint_feedback;
CREATE POLICY "feedback_select_all_scoped" ON public.complaint_feedback
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR public.current_user_role() IN ('warden', 'admin')
    OR EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id AND c.assigned_technician_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "feedback_insert_own_fixed" ON public.complaint_feedback;
CREATE POLICY "feedback_insert_own_fixed" ON public.complaint_feedback
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id
        AND c.student_id = auth.uid()
        AND c.status = 'Fixed'
    )
  );

-- ----------------------------------------------------------------------------
-- Notifications
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Storage Bucket Policies (complaint-photos)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "complaint_photos_read" ON storage.objects;
CREATE POLICY "complaint_photos_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'complaint-photos');

DROP POLICY IF EXISTS "complaint_photos_upload" ON storage.objects;
CREATE POLICY "complaint_photos_upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'complaint-photos');

DROP POLICY IF EXISTS "complaint_photos_delete_own" ON storage.objects;
CREATE POLICY "complaint_photos_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'complaint-photos' AND owner = auth.uid());
