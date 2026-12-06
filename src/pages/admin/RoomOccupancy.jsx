import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronLeft } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/StateViews';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  adminUpdateUserProfile,
  fetchAllProfiles,
  fetchHostelStructure,
  formatFriendlyError
} from '../../services/api';

export function RoomOccupancy() {
  const { t, tv } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('allocation'); // 'allocation' | 'students'
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [students, setStudents] = useState([]);

  const [buildingId, setBuildingId] = useState('');
  const [floorId, setFloorId] = useState('');
  const [roomId, setRoomId] = useState('');

  const [allocateModal, setAllocateModal] = useState(false);
  const [studentDropdownOpen, setStudentDropdownOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [bedLabel, setBedLabel] = useState('Bed 1');
  const [removeTarget, setRemoveTarget] = useState(null);

  const dropdownRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [struct, allUsers] = await Promise.all([
        fetchHostelStructure(),
        fetchAllProfiles()
      ]);
      setBuildings(struct.buildings);
      setFloors(struct.floors);
      setRooms(struct.rooms);
      setStudents(allUsers.filter((u) => u.role === 'student'));

      const bId = buildingId || struct.buildings[0]?.id || '';
      setBuildingId(bId);
      const fList = struct.floors.filter((f) => f.building_id === bId);
      const fId = floorId && fList.some((f) => f.id === floorId) ? floorId : fList[0]?.id || '';
      setFloorId(fId);
      const rList = struct.rooms.filter((r) => r.floor_id === fId && r.room_type === 'Student room');
      const rId = roomId && rList.some((r) => r.id === roomId) ? roomId : rList[0]?.id || '';
      setRoomId(rId);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [buildingId, floorId, roomId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!studentDropdownOpen) return undefined;
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setStudentDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [studentDropdownOpen]);

  const visibleFloors = useMemo(
    () => floors.filter((f) => f.building_id === buildingId),
    [floors, buildingId]
  );

  const visibleRooms = useMemo(
    () => rooms.filter((r) => r.floor_id === floorId && r.room_type === 'Student room'),
    [rooms, floorId]
  );

  const activeRoom = rooms.find((r) => r.id === roomId);
  const residents = students.filter((s) => s.room_id === roomId);
  const capacity = activeRoom?.capacity || 0;
  const occupied = residents.length;
  const availableSpaces = Math.max(0, capacity - occupied);
  const selectedStudentObj = students.find((s) => s.id === selectedStudentId);

  const handleAllocate = async (e) => {
    e.preventDefault();
    if (!selectedStudentId || !roomId) return;
    setBusy(true);
    try {
      await adminUpdateUserProfile(selectedStudentId, {
        building_id: buildingId,
        floor_id: floorId,
        room_id: roomId,
        bed_label: bedLabel.trim() || 'Bed 1'
      });
      addToast(t('Student allocated to room.'));
      setAllocateModal(false);
      setStudentDropdownOpen(false);
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAllocation = async () => {
    if (!removeTarget) return;
    setBusy(true);
    try {
      await adminUpdateUserProfile(removeTarget.id, {
        building_id: null,
        floor_id: null,
        room_id: null,
        bed_label: ''
      });
      addToast(t('{name} removed from room.', { name: removeTarget.full_name }));
      setRemoveTarget(null);
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
      setRemoveTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <button type="button" className="back-link" onClick={() => navigate('/admin')}>
            <ChevronLeft size={15} className="hf-rtl-flip" />
            <span>{t('Dashboard')}</span>
          </button>
          <p className="eyebrow">{t('adminWorkspace')}</p>
          <h1 className="page-title">{t('Room Occupancy & Student Allocation')}</h1>
        </div>

        <div className="hf-tabs">
          <button
            type="button"
            className={`hf-tab ${tab === 'allocation' ? 'active' : ''}`}
            onClick={() => setTab('allocation')}
          >
            {t('Room allocation')}
          </button>
          <button
            type="button"
            className={`hf-tab ${tab === 'students' ? 'active' : ''}`}
            onClick={() => setTab('students')}
          >
            {t('Students')}
          </button>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : tab === 'allocation' ? (
          <div className="stack-lg">
            <div className="grid-3">
              <div className="hf-field">
                <label className="hf-label" htmlFor="occ-building">
                  {t('Building')}
                </label>
                <select
                  id="occ-building"
                  className="hf-select"
                  value={buildingId}
                  onChange={(e) => {
                    const nextB = e.target.value;
                    setBuildingId(nextB);
                    const nextF = floors.find((f) => f.building_id === nextB)?.id || '';
                    setFloorId(nextF);
                    const nextR = rooms.find((r) => r.floor_id === nextF && r.room_type === 'Student room')?.id || '';
                    setRoomId(nextR);
                  }}
                >
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="occ-floor">
                  {t('Floor')}
                </label>
                <select
                  id="occ-floor"
                  className="hf-select"
                  value={floorId}
                  onChange={(e) => {
                    const nextF = e.target.value;
                    setFloorId(nextF);
                    const nextR = rooms.find((r) => r.floor_id === nextF && r.room_type === 'Student room')?.id || '';
                    setRoomId(nextR);
                  }}
                >
                  {visibleFloors.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="occ-room">
                  {t('Room')}
                </label>
                <select
                  id="occ-room"
                  className="hf-select"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                >
                  {visibleRooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {activeRoom && (
              <section
                className="hf-card"
                style={{ backgroundColor: 'var(--secondary-icon-box)' }}
              >
                <h2 className="hf-card-title" style={{ marginBottom: '0.65rem' }}>
                  {activeRoom.name}
                </h2>
                <div className="hf-dash-stats" style={{ gap: '2.5rem' }}>
                  <div>
                    <div className="hf-stat-label">{t('Capacity')}</div>
                    <div className="hf-stat-num">{capacity}</div>
                  </div>
                  <div>
                    <div className="hf-stat-label">{t('Currently occupied')}</div>
                    <div className="hf-stat-num">{occupied}</div>
                  </div>
                  <div>
                    <div className="hf-stat-label">{t('Available spaces')}</div>
                    <div className="hf-stat-num">{availableSpaces}</div>
                  </div>
                </div>
              </section>
            )}

            {residents.length === 0 ? (
              <EmptyState
                title="No residents allocated to this room"
                description="Use Allocate student below to assign a resident and bed."
                actionLabel="+ Allocate student"
                onAction={() => {
                  setSelectedStudentId(students[0]?.id || '');
                  setBedLabel(`Bed ${occupied + 1}`);
                  setStudentDropdownOpen(false);
                  setAllocateModal(true);
                }}
              />
            ) : (
              <section className="hf-table-card">
                <div className="hf-table-card-head">
                  <h2>{t('Allocated residents')}</h2>
                </div>
                <div className="hf-table-scroll">
                  <table className="hf-table">
                    <thead>
                      <tr>
                        <th>{t('STUDENT ID')}</th>
                        <th>{t('NAME')}</th>
                        <th>{t('ALLOCATION')}</th>
                        <th>{t('ACTION')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {residents.map((res) => (
                        <tr key={res.id}>
                          <td className="hf-ticket-code">{res.registration_id || '-'}</td>
                          <td>{res.full_name}</td>
                          <td>{res.bed_label || tv('Assigned')}</td>
                          <td>
                            <div className="row-wrap" style={{ justifyContent: 'center' }}>
                              <button
                                type="button"
                                className="hf-btn hf-btn-secondary hf-btn-sm"
                                onClick={() => {
                                  setSelectedStudentId(res.id);
                                  setBedLabel(res.bed_label || 'Bed 1');
                                  setStudentDropdownOpen(false);
                                  setAllocateModal(true);
                                }}
                              >
                                {t('Reassign')}
                              </button>
                              <button
                                type="button"
                                className="hf-btn hf-btn-secondary hf-btn-sm"
                                onClick={() => setRemoveTarget(res)}
                              >
                                {t('Remove')}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <div>
              <button
                type="button"
                className="hf-btn hf-btn-primary"
                onClick={() => {
                  setSelectedStudentId(students[0]?.id || '');
                  setBedLabel(`Bed ${occupied + 1}`);
                  setStudentDropdownOpen(false);
                  setAllocateModal(true);
                }}
              >
                {t('+ Allocate student')}
              </button>
            </div>
          </div>
        ) : (
          <section className="hf-table-card">
            <div className="hf-table-card-head">
              <h2>{t('All student allocations')}</h2>
            </div>
            <div className="hf-table-scroll">
              <table className="hf-table">
                <thead>
                  <tr>
                    <th>{t('STUDENT ID')}</th>
                    <th>{t('NAME')}</th>
                    <th>{t('LOCATION')}</th>
                    <th>{t('BED')}</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((st) => (
                    <tr key={st.id}>
                      <td className="hf-ticket-code">{st.registration_id || '-'}</td>
                      <td>{st.full_name}</td>
                      <td>
                        {st.building?.name
                          ? `${st.building.name} . ${st.room?.name || ''}`
                          : t('Unassigned')}
                      </td>
                      <td>{st.bed_label || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {allocateModal && (
        <div className="hf-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hf-modal">
            <h3 className="hf-modal-title">
              {t('Allocate student to {room}', { room: activeRoom?.name })}
            </h3>
            <form onSubmit={handleAllocate} className="stack-md">
              <div className="hf-field" ref={dropdownRef}>
                <label className="hf-label" id="al-student-label">
                  {t('Student')}
                </label>
                <div className="hf-custom-select">
                  <button
                    type="button"
                    aria-labelledby="al-student-label"
                    aria-expanded={studentDropdownOpen}
                    aria-haspopup="listbox"
                    className="hf-custom-select-trigger"
                    onClick={() => setStudentDropdownOpen((v) => !v)}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {selectedStudentObj
                        ? `${selectedStudentObj.full_name} (${selectedStudentObj.registration_id || selectedStudentObj.email})`
                        : t('Select a student')}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                      {Boolean(selectedStudentObj?.room_id) && (
                        <span
                          className="hf-alloc-dot"
                          title={t('Already allocated to a room')}
                          aria-label={t('Already allocated')}
                        />
                      )}
                      <ChevronDown size={15} />
                    </span>
                  </button>

                  {studentDropdownOpen && (
                    <div className="hf-custom-select-menu" role="listbox" aria-labelledby="al-student-label">
                      {students.map((s) => {
                        const isAllocated = Boolean(s.room_id);
                        const isSelected = s.id === selectedStudentId;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            className={`hf-custom-option ${isSelected ? 'selected' : ''}`}
                            onClick={() => {
                              setSelectedStudentId(s.id);
                              setStudentDropdownOpen(false);
                            }}
                          >
                            <span>
                              {s.full_name} ({s.registration_id || s.email})
                            </span>
                            {isAllocated && (
                              <span
                                className="hf-alloc-dot"
                                title={t('Already allocated')}
                                aria-label={t('Already allocated')}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="al-bed">
                  {t('Bed / space label')}
                </label>
                <input
                  id="al-bed"
                  className="hf-input"
                  value={bedLabel}
                  onChange={(e) => setBedLabel(e.target.value)}
                  placeholder="Bed 1"
                />
              </div>
              <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => {
                    setStudentDropdownOpen(false);
                    setAllocateModal(false);
                  }}
                >
                  {t('Cancel')}
                </button>
                <button type="submit" className="hf-btn hf-btn-primary hf-btn-sm" disabled={busy}>
                  {busy ? t('Allocating...') : t('Confirm allocation')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(removeTarget)}
        title={t('Remove {name} from {room}?', {
          name: removeTarget?.full_name,
          room: activeRoom?.name
        })}
        message="The student account stays active, and they can be reallocated to another room anytime."
        confirmLabel="Remove allocation"
        danger
        busy={busy}
        onConfirm={handleRemoveAllocation}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
