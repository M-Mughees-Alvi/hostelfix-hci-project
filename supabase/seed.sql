-- ============================================================================
-- HostelFix: Realistic Seed Data (Buildings, Floors, Rooms, Users, Complaints)
-- Run AFTER schema.sql and rls.sql in the Supabase SQL Editor.
-- ============================================================================

-- 1. Seed Buildings
INSERT INTO public.buildings (id, name, code, description) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Hostel A', 'HA', 'Main North Residence Block'),
  ('11111111-1111-1111-1111-111111111102', 'Hostel B', 'HB', 'East Engineering Residence Block'),
  ('11111111-1111-1111-1111-111111111103', 'Hostel C', 'HC', 'Senior Scholar Residence Block')
ON CONFLICT (name) DO NOTHING;

-- 2. Seed Floors
INSERT INTO public.floors (id, building_id, name, floor_number) VALUES
  ('22222222-2222-2222-2222-222222222101', '11111111-1111-1111-1111-111111111101', 'Ground floor', 0),
  ('22222222-2222-2222-2222-222222222102', '11111111-1111-1111-1111-111111111101', 'First floor', 1),
  ('22222222-2222-2222-2222-222222222103', '11111111-1111-1111-1111-111111111101', 'Second floor', 2),
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111102', 'Ground floor', 0),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111102', 'First floor', 1),
  ('22222222-2222-2222-2222-222222222301', '11111111-1111-1111-1111-111111111103', 'Ground floor', 0)
ON CONFLICT (building_id, floor_number) DO NOTHING;

-- 3. Seed Rooms & Common Areas
INSERT INTO public.rooms (id, building_id, floor_id, name, room_type, capacity, status, map_col, map_row) VALUES
  -- Hostel A Ground & First Floor
  ('33333333-3333-3333-3333-333333330101', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222102', 'Room 101', 'Student room', 3, 'Active', 1, 1),
  ('33333333-3333-3333-3333-333333330102', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222102', 'Room 102', 'Student room', 3, 'Active', 2, 1),
  ('33333333-3333-3333-3333-333333330103', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222102', 'Room 103', 'Student room', 3, 'Active', 3, 1),
  ('33333333-3333-3333-3333-333333330104', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222102', 'Common bathroom', 'Common area', 0, 'Active', 4, 1),
  ('33333333-3333-3333-3333-333333330105', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222102', 'Study lounge', 'Common area', 20, 'Maintenance', 5, 1),
  ('33333333-3333-3333-3333-333333330201', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222103', 'Room 201', 'Student room', 3, 'Active', 1, 2),
  ('33333333-3333-3333-3333-333333330202', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222103', 'Room 202', 'Student room', 3, 'Active', 2, 2),
  ('33333333-3333-3333-3333-333333330203', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222103', 'Room 203', 'Student room', 3, 'Active', 3, 2),
  ('33333333-3333-3333-3333-333333330001', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222101', 'Common area', 'Common area', 30, 'Active', 1, 1),
  -- Hostel B
  ('33333333-3333-3333-3333-333333331112', '11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222202', 'Room 112', 'Student room', 3, 'Active', 1, 1),
  ('33333333-3333-3333-3333-333333331214', '11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222202', 'Room 214', 'Student room', 3, 'Active', 2, 1),
  ('33333333-3333-3333-3333-333333331001', '11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222201', 'Common corridor', 'Common area', 0, 'Active', 1, 1),
  -- Hostel C
  ('33333333-3333-3333-3333-333333332101', '11111111-1111-1111-1111-111111111103', '22222222-2222-2222-2222-222222222301', 'Room 301', 'Student room', 2, 'Active', 1, 1)
ON CONFLICT (building_id, floor_id, name) DO NOTHING;

-- 4. Seed Maintenance Services (Help Desk)
INSERT INTO public.maintenance_services (service_name, specialty, hours, office_location, availability, sort_order) VALUES
  ('Plumbing', 'Plumbing', '08:00 - 17:00', 'Maintenance Office A', 'Available', 1),
  ('Electrical', 'Electrical', '08:00 - 20:00', 'Maintenance Office A', 'Busy', 2),
  ('Carpentry & furniture', 'Carpentry', '09:00 - 16:00', 'Maintenance Office B', 'Available', 3),
  ('Internet / IT support', 'IT Support', '09:00 - 17:00', 'IT Desk, Block B', 'Available', 4),
  ('AC / Cooling & Fans', 'AC / Fan', '08:30 - 18:00', 'Maintenance Office A', 'Available', 5),
  ('Housekeeping & Cleaning', 'Cleaning', '07:00 - 15:00', 'Sanitation Desk, Ground Floor', 'Available', 6)
ON CONFLICT (service_name) DO NOTHING;

-- 5. Seed Demo Users into auth.users + public.profiles
-- Password for ALL seeded demo accounts: HostelFix@2026
--   Student:    student@hostelfix.edu  (Roll No: 24F-0717)
--   Technician: tech@hostelfix.edu     (Faraz Ahmed . Plumbing)
--   Warden:     warden@hostelfix.edu   (Sameer Laeeq . Hostel A)
--   Admin:      admin@hostelfix.edu    (Hostel Administrator)
DO $$
DECLARE
  v_student_id UUID := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa001';
  v_student2_id UUID := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaa002';
  v_tech1_id UUID := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbb001';
  v_tech2_id UUID := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbb002';
  v_tech3_id UUID := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbb003';
  v_warden_id UUID := 'cccccccc-cccc-cccc-cccc-ccccccccc001';
  v_admin_id UUID := 'dddddddd-dddd-dddd-dddd-ddddddddd001';
  v_pw_hash TEXT := crypt('HostelFix@2026', gen_salt('bf'));
BEGIN
  -- Insert into auth.users safely if not present (non-null empty string tokens for GoTrue compatibility)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  ) VALUES
    (v_student_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'student@hostelfix.edu', v_pw_hash, now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Mughees Alvi","role":"student","registration_id":"24F-0717","phone":"+92 300 1234567"}',
     now(), now(), '', '', '', '', '', '', '', ''),
    (v_student2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'hamza.khan@hostelfix.edu', v_pw_hash, now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Hamza Khan","role":"student","registration_id":"24F-0812","phone":"+92 301 5551234"}',
     now(), now(), '', '', '', '', '', '', '', ''),
    (v_tech1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'tech@hostelfix.edu', v_pw_hash, now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Faraz Ahmed","role":"technician","registration_id":"TECH-101","phone":"+92 321 4449876"}',
     now(), now(), '', '', '', '', '', '', '', ''),
    (v_tech2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'sameer.tech@hostelfix.edu', v_pw_hash, now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Bilal Tariq","role":"technician","registration_id":"TECH-102","phone":"+92 322 7774321"}',
     now(), now(), '', '', '', '', '', '', '', ''),
    (v_tech3_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'usman.tech@hostelfix.edu', v_pw_hash, now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Usman Raza","role":"technician","registration_id":"TECH-103","phone":"+92 333 9998811"}',
     now(), now(), '', '', '', '', '', '', '', ''),
    (v_warden_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'warden@hostelfix.edu', v_pw_hash, now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Sameer Laeeq","role":"warden","registration_id":"WRD-001","phone":"+92 300 8887766"}',
     now(), now(), '', '', '', '', '', '', '', ''),
    (v_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'admin@hostelfix.edu', v_pw_hash, now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Faisal Aziz","role":"admin","registration_id":"ADM-001","phone":"+92 300 1112233"}',
     now(), now(), '', '', '', '', '', '', '', '')
  ON CONFLICT (id) DO NOTHING;

  -- Ensure auth.identities exist for email sign-in
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  SELECT gen_random_uuid(), u.id, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', u.id::text, now(), now(), now()
  FROM auth.users u
  WHERE u.id IN (v_student_id, v_student2_id, v_tech1_id, v_tech2_id, v_tech3_id, v_warden_id, v_admin_id)
    AND NOT EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id = u.id AND i.provider = 'email');

  -- Enrich profiles with room allocations
  UPDATE public.profiles SET
    building_id = '11111111-1111-1111-1111-111111111101',
    floor_id = '22222222-2222-2222-2222-222222222102',
    room_id = '33333333-3333-3333-3333-333333330103',
    bed_label = 'Bed 1',
    avatar_initials = 'MA'
  WHERE id = v_student_id;

  UPDATE public.profiles SET
    building_id = '11111111-1111-1111-1111-111111111101',
    floor_id = '22222222-2222-2222-2222-222222222102',
    room_id = '33333333-3333-3333-3333-333333330101',
    bed_label = 'Bed 2',
    avatar_initials = 'HK'
  WHERE id = v_student2_id;

  UPDATE public.profiles SET
    building_id = '11111111-1111-1111-1111-111111111101',
    avatar_initials = 'SL'
  WHERE id = v_warden_id;

  UPDATE public.profiles SET avatar_initials = 'FA' WHERE id IN (v_tech1_id, v_admin_id);
  UPDATE public.profiles SET avatar_initials = 'BT' WHERE id = v_tech2_id;
  UPDATE public.profiles SET avatar_initials = 'UR' WHERE id = v_tech3_id;

  -- Seed Technician Profiles
  INSERT INTO public.technician_profiles (user_id, specialty, service_location, availability, shift_start, shift_end, availability_note) VALUES
    (v_tech1_id, 'Plumbing', 'Maintenance Office A', 'Available', '10:00', '16:00', 'Covering Hostel A & B plumbing lines'),
    (v_tech2_id, 'Electrical', 'Maintenance Office A', 'Busy', '09:00', '17:00', 'Handling main panel inspection'),
    (v_tech3_id, 'Carpentry', 'Maintenance Office B', 'Available', '08:00', '14:00', 'Furniture & lock repairs')
  ON CONFLICT (user_id) DO UPDATE SET
    specialty = EXCLUDED.specialty,
    service_location = EXCLUDED.service_location,
    availability = EXCLUDED.availability,
    shift_start = EXCLUDED.shift_start,
    shift_end = EXCLUDED.shift_end;

  -- Seed Realistic Complaints (matching Figma screens & monitoring heat-map)
  INSERT INTO public.complaints (
    id, ticket_code, student_id, building_id, floor_id, room_id, location_label,
    category, title, description, priority, status, assigned_technician_id,
    eta_text, photo_urls, created_at
  ) VALUES
    (
      'eeeeeeee-eeee-eeee-eeee-eeeeeeeee104', 'HF-104', v_student_id,
      '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222102', '33333333-3333-3333-3333-333333330103',
      'Hostel A . First floor . Room 103',
      'Water', 'Water leakage in bathroom',
      'Water is leaking from the bathroom wash basin tap near the shower area.',
      'High', 'Reported', NULL, '', ARRAY['/images/sample-tap-leak.jpg'], now() - interval '3 hours'
    ),
    (
      'eeeeeeee-eeee-eeee-eeee-eeeeeeeee103', 'HF-103', v_student_id,
      '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222103', '33333333-3333-3333-3333-333333330201',
      'Hostel A . Room 201',
      'Electricity', 'Flickering desk socket',
      'Power socket near study desk sparks lightly when adapter is plugged in.',
      'Normal', 'Reported', NULL, '', '{}', now() - interval '1 day'
    ),
    (
      'eeeeeeee-eeee-eeee-eeee-eeeeeeeee101', 'HF-101', v_student_id,
      '11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222202', '33333333-3333-3333-3333-333333331112',
      'Hostel B . Room 112',
      'Furniture', 'Broken wardrobe hinge',
      'Upper door hinge of wooden wardrobe has come loose.',
      'Normal', 'Reported', NULL, '', '{}', now() - interval '2 days'
    ),
    (
      'eeeeeeee-eeee-eeee-eeee-eeeeeeeee098', 'HF-098', v_student_id,
      '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222102', '33333333-3333-3333-3333-333333330103',
      'Hostel A . Room 103',
      'AC / Fan', 'Ceiling fan not working',
      'Ceiling fan stops rotating after 10 minutes and emits a hum.',
      'Normal', 'Reported', NULL, '', '{}', now() - interval '4 days'
    ),
    (
      'eeeeeeee-eeee-eeee-eeee-eeeeeeeee091', 'HF-091', v_student_id,
      '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222101', '33333333-3333-3333-3333-333333330001',
      'Hostel A . Common area',
      'Internet', 'Wi-Fi keeps disconnecting',
      'Access point in ground floor common room drops connection every few minutes.',
      'Normal', 'Reported', NULL, '', '{}', now() - interval '5 days'
    ),
    (
      'eeeeeeee-eeee-eeee-eeee-eeeeeeeee107', 'HF-107', v_student2_id,
      '11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222202', '33333333-3333-3333-3333-333333331214',
      'Hostel B . Room 214',
      'Water', 'Slow sink drain',
      'Bathroom sink drains very slowly after morning hours.',
      'Normal', 'Reported', NULL, '', '{}', now() - interval '6 hours'
    ),
    (
      'eeeeeeee-eeee-eeee-eeee-eeeeeeeee111', 'HF-111', v_student2_id,
      '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222102', '33333333-3333-3333-3333-333333330104',
      'Hostel A . Common bathroom',
      'Water', 'Leaking shower valve',
      'Second cubicle shower valve drips continuously even when shut tight.',
      'Urgent', 'Reported', NULL, '', '{}', now() - interval '2 hours'
    )
  ON CONFLICT (ticket_code) DO NOTHING;

  -- Advance statuses through valid state machine so timelines & timestamps populate cleanly
  UPDATE public.complaints
    SET status = 'Assigned', assigned_technician_id = v_tech1_id, assigned_at = now() - interval '2 hours'
    WHERE ticket_code IN ('HF-104', 'HF-107', 'HF-111') AND status = 'Reported';

  UPDATE public.complaints
    SET status = 'Technician on the way', eta_text = 'ETA 15 min', on_way_at = now() - interval '30 minutes'
    WHERE ticket_code = 'HF-104' AND status = 'Assigned';

  UPDATE public.complaints
    SET status = 'Assigned', assigned_technician_id = v_tech2_id, assigned_at = now() - interval '20 hours'
    WHERE ticket_code = 'HF-103' AND status = 'Reported';

  UPDATE public.complaints
    SET status = 'Assigned', assigned_technician_id = v_tech3_id, assigned_at = now() - interval '1 day'
    WHERE ticket_code = 'HF-101' AND status = 'Reported';

  UPDATE public.complaints
    SET status = 'Assigned', assigned_technician_id = v_tech2_id, assigned_at = now() - interval '3 days'
    WHERE ticket_code = 'HF-098' AND status = 'Reported';
  UPDATE public.complaints SET status = 'Technician on the way' WHERE ticket_code = 'HF-098' AND status = 'Assigned';
  UPDATE public.complaints SET status = 'Under repair' WHERE ticket_code = 'HF-098' AND status = 'Technician on the way';
  UPDATE public.complaints
    SET status = 'Fixed', repair_notes = 'Replaced fan capacitor and balanced blades.', fixed_at = now() - interval '1 day'
    WHERE ticket_code = 'HF-098' AND status = 'Under repair';

  -- Insert timeline entries for HF-104 and HF-098
  INSERT INTO public.complaint_timeline (complaint_id, actor_id, stage, message, created_at)
  SELECT id, v_warden_id, 'Assigned', 'Your complaint has been assigned to the plumbing team.', now() - interval '2 hours'
  FROM public.complaints WHERE ticket_code = 'HF-104'
  AND NOT EXISTS (SELECT 1 FROM public.complaint_timeline ct WHERE ct.complaint_id = public.complaints.id AND ct.stage = 'Assigned');

  INSERT INTO public.complaint_timeline (complaint_id, actor_id, stage, message, created_at)
  SELECT id, v_tech1_id, 'Technician on the way', 'Faraz Ahmed is on the way (ETA 15 min).', now() - interval '30 minutes'
  FROM public.complaints WHERE ticket_code = 'HF-104'
  AND NOT EXISTS (SELECT 1 FROM public.complaint_timeline ct WHERE ct.complaint_id = public.complaints.id AND ct.stage = 'Technician on the way');

  INSERT INTO public.complaint_feedback (complaint_id, student_id, rating, comment)
  SELECT id, v_student_id, 4, 'Fan works quietly now, quick turnaround.'
  FROM public.complaints WHERE ticket_code = 'HF-098'
  ON CONFLICT (complaint_id) DO NOTHING;

END $$;
