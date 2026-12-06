import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Armchair,
  CheckCircle2,
  Droplets,
  ImagePlus,
  MapPin,
  MoreHorizontal,
  Sparkles,
  Wifi,
  Wind,
  Zap
} from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ErrorBanner } from '../../components/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useOffline } from '../../context/OfflineContext';
import { useToast } from '../../context/ToastContext';
import {
  createComplaint,
  fetchHostelStructure,
  formatFriendlyError
} from '../../services/api';

const CATEGORIES = [
  { id: 'Water', label: 'Water', icon: Droplets },
  { id: 'Electricity', label: 'Electricity', icon: Zap },
  { id: 'Furniture', label: 'Furniture', icon: Armchair },
  { id: 'Cleaning', label: 'Cleaning', icon: Sparkles },
  { id: 'AC / Fan', label: 'AC / Fan', icon: Wind },
  { id: 'Internet', label: 'Internet', icon: Wifi },
  { id: 'Other / Not listed', label: 'Other / Not listed', icon: MoreHorizontal }
];

export function ReportComplaint() {
  const { profile } = useAuth();
  const { t, tv } = useLanguage();
  const { isOnline, enqueueAction } = useOffline();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [rooms, setRooms] = useState([]);

  const [buildingId, setBuildingId] = useState('');
  const [floorId, setFloorId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [showFloorMap, setShowFloorMap] = useState(true);

  const [category, setCategory] = useState('Water');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState([]); // [{ file, preview }]

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);

  useEffect(() => {
    fetchHostelStructure()
      .then(({ buildings: b, floors: f, rooms: r }) => {
        setBuildings(b);
        setFloors(f);
        setRooms(r);

        const defaultB = profile?.building_id || b[0]?.id || '';
        const matchingFloors = f.filter((fl) => fl.building_id === defaultB);
        const defaultF =
          (profile?.floor_id && matchingFloors.some((fl) => fl.id === profile.floor_id)
            ? profile.floor_id
            : matchingFloors[0]?.id) || '';
        const matchingRooms = r.filter((rm) => rm.floor_id === defaultF);
        const defaultR =
          (profile?.room_id && matchingRooms.some((rm) => rm.id === profile.room_id)
            ? profile.room_id
            : matchingRooms[0]?.id) || '';

        setBuildingId(defaultB);
        setFloorId(defaultF);
        setRoomId(defaultR);
      })
      .catch((err) => setServerError(formatFriendlyError(err)));
  }, [profile?.building_id, profile?.floor_id, profile?.room_id]);

  const filteredFloors = useMemo(
    () => floors.filter((f) => f.building_id === buildingId),
    [floors, buildingId]
  );

  const filteredRooms = useMemo(
    () => rooms.filter((r) => r.floor_id === floorId),
    [rooms, floorId]
  );

  const handleBuildingChange = (nextB) => {
    setBuildingId(nextB);
    const nextFloors = floors.filter((f) => f.building_id === nextB);
    const nextF = nextFloors[0]?.id || '';
    setFloorId(nextF);
    const nextRooms = rooms.filter((r) => r.floor_id === nextF);
    setRoomId(nextRooms[0]?.id || '');
  };

  const handleFloorChange = (nextF) => {
    setFloorId(nextF);
    const nextRooms = rooms.filter((r) => r.floor_id === nextF);
    setRoomId(nextRooms[0]?.id || '');
  };

  const handlePhotoSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    const remaining = Math.max(0, 3 - photos.length);
    const additions = selected.slice(0, remaining).map((file) => ({
      file,
      preview: URL.createObjectURL(file)
    }));
    setPhotos((prev) => [...prev, ...additions]);
    e.target.value = '';
  };

  const removePhoto = (index) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const validate = () => {
    const next = {};
    if (!buildingId || !floorId || !roomId) {
      next.location = t('Please select a building, floor, and room or common area.');
    }
    if (!category) {
      next.category = t('Please choose a problem category.');
    }
    if (description.trim().length > 500) {
      next.description = t('Description must be 500 characters or fewer.');
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate() || !profile?.id) return;

    const bName = buildings.find((b) => b.id === buildingId)?.name || 'Hostel';
    const fName = floors.find((f) => f.id === floorId)?.name || '';
    const rName = rooms.find((r) => r.id === roomId)?.name || 'Room';
    const locationLabel = [bName, fName, rName].filter(Boolean).join(' . ');

    if (!isOnline) {
      enqueueAction({
        type: 'CREATE_COMPLAINT',
        payload: {
          studentId: profile.id,
          buildingId,
          floorId,
          roomId,
          locationLabel,
          category,
          description: description.trim()
        }
      });
      setCreatedTicket({
        id: null,
        ticket_code: 'QUEUED',
        location_label: locationLabel,
        category,
        queuedOffline: true
      });
      return;
    }

    setSubmitting(true);
    try {
      const created = await createComplaint({
        studentId: profile.id,
        buildingId,
        floorId,
        roomId,
        locationLabel,
        category,
        description,
        photoFiles: photos.map((p) => p.file)
      });
      addToast(t('Ticket {code} submitted successfully.', { code: created.ticket_code }));
      setCreatedTicket(created);
    } catch (err) {
      setServerError(formatFriendlyError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdTicket) {
    return (
      <div className="app-shell">
        <Navbar />
        <main className="workspace-main" style={{ maxWidth: '42rem' }}>
          <section className="hf-card stack-md" style={{ textAlign: 'center', padding: '2.5rem 2rem' }}>
            <CheckCircle2
              size={52}
              style={{ color: 'var(--success)', margin: '0 auto' }}
            />
            <p className="eyebrow" style={{ marginBottom: 0 }}>
              {createdTicket.queuedOffline ? t('QUEUED OFFLINE') : t('COMPLAINT CONFIRMATION')}
            </p>
            <h1 className="page-title">
              {createdTicket.queuedOffline
                ? t('Saved to Offline Queue')
                : t('Ticket {code} Submitted', { code: createdTicket.ticket_code })}
            </h1>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              {createdTicket.queuedOffline
                ? t(
                    'Your {category} complaint for {location} is queued and will submit automatically once internet returns.',
                    {
                      category: tv(createdTicket.category),
                      location: createdTicket.location_label
                    }
                  )
                : t(
                    'Your {category} issue at {location} is now on the 5-stage tracker with status Reported.',
                    {
                      category: tv(createdTicket.category),
                      location: createdTicket.location_label
                    }
                  )}
            </p>
            <div className="row-wrap" style={{ justifyContent: 'center', marginTop: '0.75rem' }}>
              {createdTicket.id ? (
                <button
                  type="button"
                  className="hf-btn hf-btn-primary"
                  onClick={() => navigate(`/student/complaints/${createdTicket.id}`)}
                >
                  {t('View Status Tracker')}
                </button>
              ) : (
                <button
                  type="button"
                  className="hf-btn hf-btn-primary"
                  onClick={() => navigate('/student/complaints')}
                >
                  {t('Go to My Complaints')}
                </button>
              )}
              <button
                type="button"
                className="hf-btn hf-btn-secondary"
                onClick={() => {
                  setCreatedTicket(null);
                  setDescription('');
                  setPhotos([]);
                }}
              >
                {t('Report another')}
              </button>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <p className="eyebrow">{t('studentWorkspace')}</p>
          <h1 className="page-title">{t('reportComplaint')}</h1>
        </div>

        <ErrorBanner message={serverError} />

        <form onSubmit={handleSubmit} className="stack-lg">
          <div className="grid-2" style={{ alignItems: 'stretch' }}>
            {/* 1. Location */}
            <section className="hf-card stack-md">
              <div>
                <div className="row-between">
                  <h2 className="hf-card-title" style={{ margin: 0 }}>
                    {t('1. Location')}
                  </h2>
                  <button
                    type="button"
                    className="back-link"
                    style={{ margin: 0 }}
                    onClick={() => setShowFloorMap((v) => !v)}
                  >
                    <MapPin size={14} />
                    <span>{showFloorMap ? t('Hide floor map') : t('Tap floor map')}</span>
                  </button>
                </div>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  {t('Your room is preselected. You can change the location.')}
                </p>
              </div>

              <div className="grid-2">
                <div className="hf-field">
                  <label className="hf-label" htmlFor="rep-building">
                    {t('Building')}
                  </label>
                  <select
                    id="rep-building"
                    className="hf-select"
                    value={buildingId}
                    onChange={(e) => handleBuildingChange(e.target.value)}
                  >
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="hf-field">
                  <label className="hf-label" htmlFor="rep-floor">
                    {t('Floor')}
                  </label>
                  <select
                    id="rep-floor"
                    className="hf-select"
                    value={floorId}
                    onChange={(e) => handleFloorChange(e.target.value)}
                  >
                    {filteredFloors.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="rep-room">
                  {t('Room / common area')}
                </label>
                <select
                  id="rep-room"
                  className="hf-select"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                >
                  {filteredRooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {showFloorMap && filteredRooms.length > 0 && (
                <div className="hf-floor-map" aria-label={t('Room / common area')}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {t('Tap a room or common area on this floor:')}
                  </div>
                  <div className="hf-map-grid">
                    {filteredRooms.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        className={`hf-map-room ${r.id === roomId ? 'selected' : ''}`}
                        onClick={() => setRoomId(r.id)}
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {errors.location && (
                <span className="hf-field-error">
                  <AlertCircle size={13} /> {errors.location}
                </span>
              )}
            </section>

            {/* 2. Select category */}
            <section className="hf-card stack-md">
              <h2 className="hf-card-title" style={{ margin: 0 }}>
                {t('2. Select category')}
              </h2>
              <div className="hf-category-grid" role="radiogroup" aria-label={t('Category')}>
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`hf-cat-tile ${active ? 'selected' : ''}`}
                      onClick={() => setCategory(cat.id)}
                    >
                      <Icon size={22} />
                      <span>{tv(cat.label)}</span>
                    </button>
                  );
                })}
              </div>
              {errors.category && (
                <span className="hf-field-error">
                  <AlertCircle size={13} /> {errors.category}
                </span>
              )}
            </section>

            {/* 3. Description */}
            <section className="hf-card stack-sm">
              <h2 className="hf-card-title" style={{ margin: 0 }}>
                {t('3. Description')}
              </h2>
              <div className="hf-field">
                <label className="hf-label" htmlFor="rep-desc">
                  {t('Describe the problem')}
                </label>
                <textarea
                  id="rep-desc"
                  className={`hf-textarea ${errors.description ? 'has-error' : ''}`}
                  placeholder={t('Enter issue details here...')}
                  maxLength={500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <div className="row-between" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <span>{description.length} / 500</span>
                  {errors.description && (
                    <span className="hf-field-error">
                      <AlertCircle size={12} /> {errors.description}
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* 4. Attach photos (optional) */}
            <section className="hf-card stack-md">
              <div>
                <h2 className="hf-card-title" style={{ margin: 0 }}>
                  {t('4. Attach photos (optional)')}
                </h2>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  {t('Up to three photos')}
                </p>
              </div>

              <div className="hf-photo-grid">
                {[0, 1, 2].map((slotIdx) => {
                  const photo = photos[slotIdx];
                  return (
                    <div key={slotIdx} className="hf-photo-slot">
                      {photo ? (
                        <>
                          <img src={photo.preview} alt={`Complaint attachment ${slotIdx + 1}`} />
                          <button
                            type="button"
                            className="hf-photo-remove"
                            onClick={() => removePhoto(slotIdx)}
                            aria-label={t('Remove photo {num}', { num: slotIdx + 1 })}
                          >
                            ×
                          </button>
                        </>
                      ) : (
                        <ImagePlus size={22} />
                      )}
                    </div>
                  );
                })}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={handlePhotoSelect}
              />

              <div>
                <button
                  type="button"
                  className="hf-btn hf-btn-dark hf-btn-sm"
                  disabled={photos.length >= 3}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {t('Upload photo')}
                </button>
              </div>
            </section>
          </div>

          <div className="row-wrap">
            <button type="submit" className="hf-btn hf-btn-primary" disabled={submitting}>
              {submitting ? t('Submitting...') : t('submitComplaint')}
            </button>
            <button
              type="button"
              className="hf-btn hf-btn-secondary"
              onClick={() => {
                if (description.trim() || photos.length > 0) {
                  setConfirmCancel(true);
                } else {
                  navigate('/student');
                }
              }}
            >
              {t('cancel')}
            </button>
          </div>
        </form>
      </main>

      <ConfirmModal
        open={confirmCancel}
        title="Discard complaint draft?"
        message="Your typed details and attached photos have not been submitted yet."
        confirmLabel="Discard draft"
        danger
        onConfirm={() => navigate('/student')}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  );
}
