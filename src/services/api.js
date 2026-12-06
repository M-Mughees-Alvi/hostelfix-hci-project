import { supabase, isSupabaseConfigured, createEphemeralSupabaseClient } from '../lib/supabase';

function ensureClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Backend connection is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
    );
  }
  return supabase;
}

export function formatFriendlyError(err) {
  if (!err) return 'Something went wrong. Please try again.';
  const msg = typeof err === 'string' ? err : err.message || 'Unexpected error';
  if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
    return 'No internet connection. Check your network and try again.';
  }
  if (msg.toLowerCase().includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  return msg;
}

export function formatRelativeTime(isoDate, lang = 'en') {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return lang === 'ur' ? 'ابھی' : 'Just now';
  if (diffMin < 60) return lang === 'ur' ? `${diffMin} منٹ پہلے` : `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  const sameDay = new Date().toDateString() === date.toDateString();
  if (sameDay) {
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return lang === 'ur' ? `آج، ${timeStr}` : `Today, ${timeStr}`;
  }
  if (diffHours < 48) return lang === 'ur' ? 'کل' : 'Yesterday';
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return lang === 'ur' ? `${diffDays} دن پہلے` : `${diffDays} days ago`;
  return date.toLocaleDateString(lang === 'ur' ? 'ur-PK' : [], {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

/* ==========================================================================
   Structure & Services Lookups
   ========================================================================== */
export async function fetchHostelStructure() {
  const client = ensureClient();
  const [buildingsRes, floorsRes, roomsRes] = await Promise.all([
    client.from('buildings').select('*').order('name'),
    client.from('floors').select('*').order('floor_number'),
    client.from('rooms').select('*').order('name')
  ]);
  if (buildingsRes.error) throw buildingsRes.error;
  if (floorsRes.error) throw floorsRes.error;
  if (roomsRes.error) throw roomsRes.error;
  return {
    buildings: buildingsRes.data || [],
    floors: floorsRes.data || [],
    rooms: roomsRes.data || []
  };
}

export async function fetchMaintenanceServices() {
  const client = ensureClient();
  const { data, error } = await client
    .from('maintenance_services')
    .select('*')
    .order('sort_order');
  if (error) throw error;
  return data || [];
}

/* ==========================================================================
   Photo Upload (Supabase Storage -> complaint-photos bucket)
   ========================================================================== */
export async function uploadComplaintPhotos(files, userId) {
  if (!files || files.length === 0) return [];
  const client = ensureClient();
  const uploadedUrls = [];

  for (const file of files.slice(0, 3)) {
    if (typeof file === 'string') {
      uploadedUrls.push(file);
      continue;
    }
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadErr } = await client.storage
      .from('complaint-photos')
      .upload(path, file, { upsert: false });

    if (uploadErr) throw uploadErr;

    const { data: urlData } = client.storage.from('complaint-photos').getPublicUrl(path);
    uploadedUrls.push(urlData.publicUrl);
  }
  return uploadedUrls;
}

/* ==========================================================================
   Complaints CRUD & Tracking
   ========================================================================== */
export async function fetchComplaints({ studentId, technicianId, buildingId, status, category } = {}) {
  const client = ensureClient();
  let query = client
    .from('complaints')
    .select(`
      *,
      student:profiles!complaints_student_id_fkey(id, full_name, email, registration_id, avatar_initials),
      technician:profiles!complaints_assigned_technician_id_fkey(id, full_name, email, avatar_initials),
      building:buildings(id, name, code),
      floor:floors(id, name, floor_number),
      room:rooms(id, name, room_type),
      feedback:complaint_feedback(*)
    `)
    .order('created_at', { ascending: false });

  if (studentId) query = query.eq('student_id', studentId);
  if (technicianId) query = query.eq('assigned_technician_id', technicianId);
  if (buildingId) query = query.eq('building_id', buildingId);
  if (status) query = query.eq('status', status);
  if (category) query = query.eq('category', category);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function fetchComplaintById(id) {
  const client = ensureClient();
  const { data: complaint, error } = await client
    .from('complaints')
    .select(`
      *,
      student:profiles!complaints_student_id_fkey(id, full_name, email, registration_id, phone, avatar_initials),
      technician:profiles!complaints_assigned_technician_id_fkey(id, full_name, email, phone, avatar_initials),
      building:buildings(id, name, code),
      floor:floors(id, name, floor_number),
      room:rooms(id, name, room_type),
      feedback:complaint_feedback(*)
    `)
    .eq('id', id)
    .single();

  if (error) throw error;

  let technicianSpecialty = '';
  if (complaint?.assigned_technician_id) {
    const { data: tp } = await client
      .from('technician_profiles')
      .select('specialty, service_location')
      .eq('user_id', complaint.assigned_technician_id)
      .maybeSingle();
    technicianSpecialty = tp?.specialty || '';
  }

  const { data: timeline, error: tlErr } = await client
    .from('complaint_timeline')
    .select('*, actor:profiles(full_name, role)')
    .eq('complaint_id', id)
    .order('created_at', { ascending: true });

  if (tlErr) throw tlErr;

  return {
    ...complaint,
    technicianSpecialty,
    timeline: timeline || []
  };
}

export async function createComplaint({
  studentId,
  buildingId,
  floorId,
  roomId,
  locationLabel,
  category,
  description,
  photoFiles = [],
  clientOfflineId = null
}) {
  const client = ensureClient();
  const photoUrls = await uploadComplaintPhotos(photoFiles, studentId);

  const { data, error } = await client
    .from('complaints')
    .insert({
      student_id: studentId,
      building_id: buildingId,
      floor_id: floorId,
      room_id: roomId,
      location_label: locationLabel,
      category,
      title: `${category} issue`,
      description: description.trim(),
      photo_urls: photoUrls,
      client_offline_id: clientOfflineId
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function cancelComplaint(complaintId) {
  const client = ensureClient();
  const { error } = await client.from('complaints').delete().eq('id', complaintId);
  if (error) throw error;
}

export async function submitResolutionFeedback({ complaintId, studentId, rating, comment }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('complaint_feedback')
    .insert({
      complaint_id: complaintId,
      student_id: studentId,
      rating,
      comment: comment.trim()
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/* ==========================================================================
   Technician & Warden Operations
   ========================================================================== */
export async function advanceComplaintStage({ complaintId, nextStage, repairNotes = null, completionPhotoFiles = [], userId }) {
  const client = ensureClient();
  let completionPhotoUrls = null;
  if (completionPhotoFiles && completionPhotoFiles.length > 0) {
    completionPhotoUrls = await uploadComplaintPhotos(completionPhotoFiles, userId);
  }

  const { data, error } = await client.rpc('advance_complaint_stage', {
    p_complaint_id: complaintId,
    p_next_stage: nextStage,
    p_repair_notes: repairNotes,
    p_completion_photos: completionPhotoUrls
  });
  if (error) throw error;
  return data;
}

export async function updateComplaintPriority(complaintId, priority) {
  const client = ensureClient();
  const { data, error } = await client
    .from('complaints')
    .update({ priority })
    .eq('id', complaintId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function assignTechnicianToComplaint({ complaintId, technicianId, priority }) {
  const client = ensureClient();
  const { data, error } = await client.rpc('assign_technician_to_complaint', {
    p_complaint_id: complaintId,
    p_technician_id: technicianId,
    p_priority: priority || null
  });
  if (error) throw error;
  return data;
}

export async function fetchTechniciansWithWorkload() {
  const client = ensureClient();
  const [techsRes, activeJobsRes] = await Promise.all([
    client
      .from('profiles')
      .select(`
        id, full_name, email, phone, avatar_initials, is_active,
        technician_profile:technician_profiles(*)
      `)
      .eq('role', 'technician')
      .eq('is_active', true)
      .order('full_name'),
    client
      .from('complaints')
      .select('assigned_technician_id, status')
      .neq('status', 'Fixed')
      .not('assigned_technician_id', 'is', null)
  ]);

  if (techsRes.error) throw techsRes.error;
  if (activeJobsRes.error) throw activeJobsRes.error;

  const counts = {};
  (activeJobsRes.data || []).forEach((row) => {
    counts[row.assigned_technician_id] = (counts[row.assigned_technician_id] || 0) + 1;
  });

  return (techsRes.data || []).map((t) => ({
    ...t,
    techInfo: Array.isArray(t.technician_profile) ? t.technician_profile[0] : t.technician_profile,
    activeJobs: counts[t.id] || 0
  }));
}

export async function updateMyTechnicianSchedule(userId, payload) {
  const client = ensureClient();
  const { data, error } = await client
    .from('technician_profiles')
    .upsert({
      user_id: userId,
      availability: payload.availability,
      shift_start: payload.shift_start,
      shift_end: payload.shift_end,
      availability_note: payload.availability_note,
      updated_at: new Date().toISOString()
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/* ==========================================================================
   Notifications & Profile
   ========================================================================== */
export async function fetchNotifications(userId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('notifications')
    .select('*, complaint:complaints(id, ticket_code)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function markAllNotificationsRead(userId) {
  const client = ensureClient();
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
}

export async function markNotificationRead(id) {
  const client = ensureClient();
  const { error } = await client.from('notifications').update({ is_read: true }).eq('id', id);
  if (error) throw error;
}

export async function updateProfile(userId, updates) {
  const client = ensureClient();
  const { data, error } = await client
    .from('profiles')
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function changeOwnPassword(newPassword, currentPassword = '', email = '') {
  const client = ensureClient();
  if (currentPassword && email) {
    const authClient = createEphemeralSupabaseClient() || client;
    const { error: verifyErr } = await authClient.auth.signInWithPassword({
      email,
      password: currentPassword
    });
    if (verifyErr) {
      throw new Error('Current password is incorrect.');
    }
  }
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

/* ==========================================================================
   Administrator Operations
   ========================================================================== */
export async function createBuilding({ name, code, description = '' }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('buildings')
    .insert({ name: name.trim(), code: code.trim().toUpperCase(), description: description.trim() })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function createFloor({ building_id, name, floor_number }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('floors')
    .insert({ building_id, name: name.trim(), floor_number: Number(floor_number) })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateFloor(id, updates) {
  const client = ensureClient();
  const { data, error } = await client.from('floors').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteFloor(id) {
  const client = ensureClient();
  const { error } = await client.from('floors').delete().eq('id', id);
  if (error) throw error;
}

export async function createRoom(payload) {
  const client = ensureClient();
  const { data, error } = await client.from('rooms').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function createRoomsBulk(rows) {
  const client = ensureClient();
  const { data, error } = await client.from('rooms').insert(rows).select();
  if (error) throw error;
  return data || [];
}

export async function updateRoom(id, payload) {
  const client = ensureClient();
  const { data, error } = await client.from('rooms').update(payload).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteRoom(id) {
  const client = ensureClient();
  const { error } = await client.from('rooms').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchAllProfiles() {
  const client = ensureClient();
  const { data, error } = await client
    .from('profiles')
    .select(`
      *,
      building:buildings(id, name),
      floor:floors(id, name),
      room:rooms(id, name),
      technician_profile:technician_profiles(*)
    `)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function adminCreateUser({
  fullName,
  email,
  password,
  registrationId,
  phone,
  role,
  buildingId,
  floorId,
  roomId,
  specialty,
  serviceLocation,
  shiftStart,
  shiftEnd
}) {
  const ephemeral = createEphemeralSupabaseClient();
  if (!ephemeral) throw new Error('Supabase is not configured.');

  const { data, error } = await ephemeral.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
        registration_id: registrationId.trim(),
        phone: phone?.trim() || '',
        role
      }
    }
  });
  if (error) throw error;

  const userId = data.user?.id;
  if (userId) {
    const client = ensureClient();
    await client
      .from('profiles')
      .update({
        role,
        building_id: buildingId || null,
        floor_id: floorId || null,
        room_id: roomId || null
      })
      .eq('id', userId);

    if (role === 'technician') {
      await client.from('technician_profiles').upsert({
        user_id: userId,
        specialty: specialty || 'Plumbing',
        service_location: serviceLocation || 'Maintenance Office A',
        availability: 'Available',
        shift_start: shiftStart || '09:00',
        shift_end: shiftEnd || '17:00'
      });
    }
  }
  return data;
}

export async function adminUpdateUserProfile(userId, updates) {
  const client = ensureClient();
  const { data, error } = await client
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function adminUpdateTechnicianProfile(userId, updates) {
  const client = ensureClient();
  const { data, error } = await client
    .from('technician_profiles')
    .upsert({ user_id: userId, ...updates, updated_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function adminDeleteUser(userId) {
  const client = ensureClient();
  const { error } = await client.rpc('admin_delete_user', { p_user_id: userId });
  if (error) throw error;
}
