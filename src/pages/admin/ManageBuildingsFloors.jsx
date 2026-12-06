import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/StateViews';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  createBuilding,
  createFloor,
  deleteFloor,
  fetchHostelStructure,
  formatFriendlyError,
  updateFloor
} from '../../services/api';

export function ManageBuildingsFloors() {
  const { lang, t } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [buildingModal, setBuildingModal] = useState(false);
  const [bName, setBName] = useState('');
  const [bCode, setBCode] = useState('');

  const [floorModal, setFloorModal] = useState(null); // null | { mode: 'add' | 'edit', floor? }
  const [fBuildingId, setFBuildingId] = useState('');
  const [fName, setFName] = useState('');
  const [fNumber, setFNumber] = useState('0');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const struct = await fetchHostelStructure();
      setBuildings(struct.buildings);
      setFloors(struct.floors);
      setRooms(struct.rooms);
      if (struct.buildings[0]?.id && !fBuildingId) {
        setFBuildingId(struct.buildings[0].id);
      }
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [fBuildingId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddBuilding = async (e) => {
    e.preventDefault();
    if (!bName.trim() || !bCode.trim()) return;
    setBusy(true);
    try {
      await createBuilding({ name: bName, code: bCode });
      addToast(t('Building "{name}" added.', { name: bName.trim() }));
      setBName('');
      setBCode('');
      setBuildingModal(false);
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveFloor = async (e) => {
    e.preventDefault();
    if (!fBuildingId || !fName.trim()) return;
    setBusy(true);
    try {
      if (floorModal?.mode === 'edit' && floorModal.floor) {
        await updateFloor(floorModal.floor.id, {
          name: fName.trim(),
          floor_number: Number(fNumber)
        });
        addToast(t('Floor updated.'));
      } else {
        await createFloor({
          building_id: fBuildingId,
          name: fName,
          floor_number: Number(fNumber)
        });
        addToast(t('Floor "{name}" added.', { name: fName.trim() }));
      }
      setFloorModal(null);
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteFloor = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteFloor(deleteTarget.id);
      addToast(t('Floor "{name}" removed.', { name: deleteTarget.name }));
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const totalBuildings = buildings.length;
  const totalFloors = floors.length;

  const structureRows = useMemo(() => {
    const sortedBuildings = [...buildings].sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', undefined, {
        numeric: true,
        sensitivity: 'base'
      })
    );

    const rows = [];
    sortedBuildings.forEach((b) => {
      const buildingFloors = floors
        .filter((fl) => fl.building_id === b.id)
        .sort((a, c) => (a.floor_number ?? 0) - (c.floor_number ?? 0));

      if (buildingFloors.length === 0) {
        rows.push({
          key: `building-${b.id}`,
          building: b,
          floor: null,
          roomCount: null
        });
      } else {
        buildingFloors.forEach((fl) => {
          const roomCount = rooms.filter((r) => r.floor_id === fl.id).length;
          rows.push({
            key: `floor-${fl.id}`,
            building: b,
            floor: fl,
            roomCount
          });
        });
      }
    });
    return rows;
  }, [buildings, floors, rooms]);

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
          <h1 className="page-title">{t('Manage Buildings & Floors')}</h1>
        </div>

        <div className="hf-tabs">
          <button type="button" className="hf-tab active">
            {t('Buildings & Floors')}
          </button>
          <button
            type="button"
            className="hf-tab"
            onClick={() => navigate('/admin/rooms')}
          >
            {t('Rooms & Areas')}
          </button>
        </div>

        <div className="row-wrap" style={{ marginBottom: '1.25rem' }}>
          <button
            type="button"
            className="hf-btn hf-btn-primary hf-btn-sm"
            onClick={() => setBuildingModal(true)}
          >
            {t('+ Add building')}
          </button>
          <button
            type="button"
            className="hf-btn hf-btn-secondary hf-btn-sm"
            onClick={() => {
              setFBuildingId(buildings[0]?.id || '');
              setFName('');
              setFNumber('0');
              setFloorModal({ mode: 'add' });
            }}
          >
            {t('+ Add floor')}
          </button>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : structureRows.length === 0 ? (
          <EmptyState
            title="No buildings configured"
            description="Add a hostel building to organize floors, rooms, and complaint locations."
          />
        ) : (
          <section className="hf-table-card">
            <div className="hf-table-card-head">
              <h2>{t('Hostel structure')}</h2>
              <span className="hf-header-meta">
                {lang === 'ur'
                  ? t('{floors} floors across {buildings} buildings', {
                      floors: totalFloors,
                      buildings: totalBuildings
                    })
                  : `${totalFloors} floor${totalFloors === 1 ? '' : 's'} across ${totalBuildings} building${totalBuildings === 1 ? '' : 's'}`}
              </span>
            </div>
            <div className="hf-table-scroll">
              <table className="hf-table">
                <thead>
                  <tr>
                    <th>{t('BUILDING')}</th>
                    <th>{t('FLOOR')}</th>
                    <th>{t('ROOMS')}</th>
                    <th>{t('ACTION')}</th>
                  </tr>
                </thead>
                <tbody>
                  {structureRows.map((row) => {
                    const { building: b, floor: fl, roomCount } = row;
                    const roomDisplay = !fl
                      ? t('No Rooms')
                      : lang === 'ur'
                      ? t('{count} Rooms', { count: roomCount })
                      : `${roomCount} ${roomCount === 1 ? 'Room' : 'Rooms'}`;

                    return (
                      <tr key={row.key}>
                        <td className="hf-ticket-code">{b.name}</td>
                        <td style={!fl ? { color: 'var(--text-muted)' } : undefined}>
                          {fl ? fl.name : t('No Floors')}
                        </td>
                        <td style={!fl ? { color: 'var(--text-muted)' } : undefined}>
                          {roomDisplay}
                        </td>
                        <td>
                          <div className="row-wrap" style={{ justifyContent: 'center' }}>
                            {fl ? (
                              <>
                                <button
                                  type="button"
                                  className="hf-btn hf-btn-secondary hf-btn-sm"
                                  onClick={() => {
                                    setFBuildingId(fl.building_id);
                                    setFName(fl.name);
                                    setFNumber(String(fl.floor_number));
                                    setFloorModal({ mode: 'edit', floor: fl });
                                  }}
                                >
                                  {t('Edit')}
                                </button>
                                <button
                                  type="button"
                                  className="hf-btn hf-btn-secondary hf-btn-sm"
                                  onClick={() => setDeleteTarget(fl)}
                                >
                                  {t('Delete')}
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="hf-btn hf-btn-secondary hf-btn-sm"
                                onClick={() => {
                                  setFBuildingId(b.id);
                                  setFName('');
                                  setFNumber('0');
                                  setFloorModal({ mode: 'add' });
                                }}
                              >
                                {t('+ Add floor')}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {buildingModal && (
        <div className="hf-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hf-modal">
            <h3 className="hf-modal-title">{t('Add hostel building')}</h3>
            <form onSubmit={handleAddBuilding} className="stack-md">
              <div className="hf-field">
                <label className="hf-label" htmlFor="b-name">
                  {t('Building name')}
                </label>
                <input
                  id="b-name"
                  className="hf-input"
                  placeholder="Hostel D"
                  value={bName}
                  onChange={(e) => setBName(e.target.value)}
                  required
                />
              </div>
              <div className="hf-field">
                <label className="hf-label" htmlFor="b-code">
                  {t('Code')}
                </label>
                <input
                  id="b-code"
                  className="hf-input"
                  placeholder="HD"
                  value={bCode}
                  onChange={(e) => setBCode(e.target.value)}
                  required
                />
              </div>
              <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => setBuildingModal(false)}
                >
                  {t('Cancel')}
                </button>
                <button type="submit" className="hf-btn hf-btn-primary hf-btn-sm" disabled={busy}>
                  {busy ? t('Saving...') : t('Add building')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {floorModal && (
        <div className="hf-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hf-modal">
            <h3 className="hf-modal-title">
              {floorModal.mode === 'edit' ? t('Edit floor') : t('Add floor')}
            </h3>
            <form onSubmit={handleSaveFloor} className="stack-md">
              {floorModal.mode === 'add' && (
                <div className="hf-field">
                  <label className="hf-label" htmlFor="fl-building">
                    {t('Building')}
                  </label>
                  <select
                    id="fl-building"
                    className="hf-select"
                    value={fBuildingId}
                    onChange={(e) => setFBuildingId(e.target.value)}
                  >
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="hf-field">
                <label className="hf-label" htmlFor="fl-name">
                  {t('Floor label')}
                </label>
                <input
                  id="fl-name"
                  className="hf-input"
                  placeholder="Second floor"
                  value={fName}
                  onChange={(e) => setFName(e.target.value)}
                  required
                />
              </div>
              <div className="hf-field">
                <label className="hf-label" htmlFor="fl-num">
                  {t('Floor number')}
                </label>
                <input
                  id="fl-num"
                  type="number"
                  min="0"
                  className="hf-input"
                  value={fNumber}
                  onChange={(e) => setFNumber(e.target.value)}
                  required
                />
              </div>
              <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => setFloorModal(null)}
                >
                  {t('Cancel')}
                </button>
                <button type="submit" className="hf-btn hf-btn-primary hf-btn-sm" disabled={busy}>
                  {busy ? t('Saving...') : t('Save floor')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={t('Delete {name}?', { name: deleteTarget?.name })}
        message="Deleting a floor will also remove rooms belonging to it. Complaints linked to those rooms will prevent deletion."
        confirmLabel="Delete floor"
        danger
        busy={busy}
        onConfirm={handleDeleteFloor}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
