import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Download } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/StateViews';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchComplaints,
  fetchHostelStructure,
  formatFriendlyError
} from '../../services/api';

export function MonitoringAnalytics() {
  const { t, tv } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview'); // 'overview' | 'heatmap' | 'trends'
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [complaints, setComplaints] = useState([]);

  const [buildingId, setBuildingId] = useState('All');
  const [floorId, setFloorId] = useState('All');
  const [period, setPeriod] = useState('month'); // 'week' | 'month' | 'all'
  const [selectedRoomId, setSelectedRoomId] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [struct, comps] = await Promise.all([
        fetchHostelStructure(),
        fetchComplaints()
      ]);
      setBuildings(struct.buildings);
      setFloors(struct.floors);
      setRooms(struct.rooms);
      setComplaints(comps);
      if (struct.buildings[0]?.id) {
        setBuildingId(struct.buildings[0].id);
      }
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visibleFloors = useMemo(() => {
    if (buildingId === 'All') return floors;
    return floors.filter((f) => f.building_id === buildingId);
  }, [floors, buildingId]);

  const filteredComplaints = useMemo(() => {
    const now = Date.now();
    return complaints.filter((c) => {
      if (buildingId !== 'All' && c.building_id !== buildingId) return false;
      if (floorId !== 'All' && c.floor_id !== floorId) return false;
      if (period === 'week') {
        if (now - new Date(c.created_at).getTime() > 7 * 86400000) return false;
      } else if (period === 'month') {
        if (now - new Date(c.created_at).getTime() > 30 * 86400000) return false;
      }
      return true;
    });
  }, [complaints, buildingId, floorId, period]);

  const heatRooms = useMemo(() => {
    const targetRooms = rooms.filter((r) => {
      if (buildingId !== 'All' && r.building_id !== buildingId) return false;
      if (floorId !== 'All' && r.floor_id !== floorId) return false;
      return true;
    });

    const countMap = {};
    filteredComplaints.forEach((c) => {
      countMap[c.room_id] = (countMap[c.room_id] || 0) + 1;
    });

    return targetRooms.map((r) => ({
      ...r,
      count: countMap[r.id] || 0
    }));
  }, [rooms, filteredComplaints, buildingId, floorId]);

  const maxRoomCount = Math.max(1, ...heatRooms.map((r) => r.count));

  const categoryCounts = useMemo(() => {
    const map = {};
    filteredComplaints.forEach((c) => {
      map[c.category] = (map[c.category] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filteredComplaints]);

  const maxCategoryCount = Math.max(1, ...categoryCounts.map(([, count]) => count));
  const totalReported = filteredComplaints.length;
  const totalFixed = filteredComplaints.filter((c) => c.status === 'Fixed').length;
  const maxStatusCount = Math.max(1, totalReported, totalFixed);

  const avgRating = useMemo(() => {
    const ratings = filteredComplaints
      .map((c) => (Array.isArray(c.feedback) ? c.feedback[0]?.rating : c.feedback?.rating))
      .filter(Boolean);
    if (!ratings.length) return null;
    return (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1);
  }, [filteredComplaints]);

  const handleExport = () => {
    const headers = ['Ticket', 'Room', 'Category', 'Status', 'Created'];
    const rows = filteredComplaints.map((c) => [
      c.ticket_code,
      `"${(c.location_label || '').replace(/"/g, '""')}"`,
      c.category,
      c.status,
      new Date(c.created_at).toISOString()
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hostelfix-analytics-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast(t('Analytics report exported.'));
  };

  const getHeatColors = (count) => {
    const ratio = count / maxRoomCount;
    if (ratio >= 0.75 && count > 0) return { bg: 'var(--heat-4-bg)', color: 'var(--heat-4-text)' };
    if (ratio >= 0.45 && count > 0) return { bg: 'var(--heat-3-bg)', color: 'var(--heat-3-text)' };
    if (count > 0) return { bg: 'var(--heat-2-bg)', color: 'var(--heat-2-text)' };
    return { bg: 'var(--heat-1-bg)', color: 'var(--heat-1-text)' };
  };

  const roomTickets = selectedRoomId
    ? filteredComplaints.filter((c) => c.room_id === selectedRoomId)
    : [];

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header row-between">
          <div>
            <button type="button" className="back-link" onClick={() => navigate('/warden')}>
              <ChevronLeft size={15} className="hf-rtl-flip" />
              <span>{t('Dashboard')}</span>
            </button>
            <p className="eyebrow">{t('wardenWorkspace')}</p>
            <h1 className="page-title">{t('Monitoring, Heat-map & Analytics')}</h1>
          </div>
          <button type="button" className="hf-btn hf-btn-secondary hf-btn-sm" onClick={handleExport}>
            <Download size={15} />
            <span>{t('Export report')}</span>
          </button>
        </div>

        <div className="hf-tabs">
          {[
            { id: 'overview', label: t('Overview') },
            { id: 'heatmap', label: t('Heat-map') },
            { id: 'trends', label: t('Trends') }
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`hf-tab ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
          <div className="hf-field">
            <label className="hf-label" htmlFor="mon-building">
              {t('Building')}
            </label>
            <select
              id="mon-building"
              className="hf-select"
              value={buildingId}
              onChange={(e) => {
                setBuildingId(e.target.value);
                setFloorId('All');
                setSelectedRoomId('');
              }}
            >
              <option value="All">{t('All buildings')}</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="hf-field">
            <label className="hf-label" htmlFor="mon-floor">
              {t('Floor')}
            </label>
            <select
              id="mon-floor"
              className="hf-select"
              value={floorId}
              onChange={(e) => {
                setFloorId(e.target.value);
                setSelectedRoomId('');
              }}
            >
              <option value="All">{t('All')}</option>
              {visibleFloors.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="hf-field">
            <label className="hf-label" htmlFor="mon-period">
              {t('Period')}
            </label>
            <select
              id="mon-period"
              className="hf-select"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="week">{t('This week')}</option>
              <option value="month">{t('This month')}</option>
              <option value="all">{t('All time')}</option>
            </select>
          </div>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : (
          <div className="stack-lg">
            <div
              className={tab === 'overview' ? 'grid-2' : 'stack-lg'}
              style={tab === 'overview' ? { alignItems: 'start' } : undefined}
            >
              {(tab === 'overview' || tab === 'heatmap') && (
                <section className="hf-card">
                  <h2 className="hf-card-title">{t('Issue density by location')}</h2>
                  {heatRooms.length === 0 ? (
                    <EmptyState
                      title="No rooms configured"
                      description="Add rooms under Hostel Setup to monitor location density."
                    />
                  ) : (
                    <>
                      <div className="hf-heatmap-grid">
                        {heatRooms.map((room) => {
                          const colors = getHeatColors(room.count);
                          return (
                            <button
                              key={room.id}
                              type="button"
                              className={`hf-heat-tile ${selectedRoomId === room.id ? 'selected' : ''}`}
                              style={{ backgroundColor: colors.bg, color: colors.color }}
                              onClick={() =>
                                setSelectedRoomId((prev) => (prev === room.id ? '' : room.id))
                              }
                            >
                              <span className="hf-heat-room">{room.name}</span>
                              <span className="hf-heat-count">{room.count}</span>
                            </button>
                          );
                        })}
                      </div>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {t('Lighter = fewer complaints . Darker = more complaints (tap any room to inspect)')}
                      </p>
                    </>
                  )}
                </section>
              )}

              {(tab === 'overview' || tab === 'trends') && (
                <section className="hf-card stack-md">
                  <h2 className="hf-card-title" style={{ margin: 0 }}>
                    {t('Category and status trends')}
                  </h2>

                  <div className="hf-bar-list">
                    {categoryCounts.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: 0 }}>
                        {t('No complaints in the selected period.')}
                      </p>
                    ) : (
                      categoryCounts.map(([cat, count]) => (
                        <div key={cat}>
                          <div className="hf-bar-meta">
                            <span>{tv(cat)}</span>
                            <span>{count}</span>
                          </div>
                          <div className="hf-bar-track">
                            <div
                              className="hf-bar-fill"
                              style={{ width: `${Math.round((count / maxCategoryCount) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div style={{ paddingTop: '0.35rem', borderTop: '1px solid var(--border-card)' }}>
                    <div className="row-between" style={{ marginBottom: '0.65rem' }}>
                      <strong style={{ fontSize: '0.875rem' }}>{t('Reported vs Fixed')}</strong>
                      {avgRating && (
                        <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                          {t('Avg rating:')} <strong>{avgRating} / 5</strong>
                        </span>
                      )}
                    </div>
                    <div className="hf-bar-list">
                      <div>
                        <div className="hf-bar-meta">
                          <span>{tv('Reported')}</span>
                          <span>{totalReported}</span>
                        </div>
                        <div className="hf-bar-track">
                          <div
                            className="hf-bar-fill danger"
                            style={{ width: `${Math.round((totalReported / maxStatusCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="hf-bar-meta">
                          <span>{tv('Fixed')}</span>
                          <span>{totalFixed}</span>
                        </div>
                        <div className="hf-bar-track">
                          <div
                            className="hf-bar-fill"
                            style={{ width: `${Math.round((totalFixed / maxStatusCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}
            </div>

            {selectedRoomId && (
              <section className="hf-card stack-sm">
                <h3 className="hf-card-title" style={{ margin: 0 }}>
                  {t('Tickets in {room} ({count})', {
                    room: rooms.find((r) => r.id === selectedRoomId)?.name,
                    count: roomTickets.length
                  })}
                </h3>
                {roomTickets.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {t('No complaints recorded for this room in the selected period.')}
                  </p>
                ) : (
                  <div className="stack-sm">
                    {roomTickets.map((c) => (
                      <div key={c.id} className="row-between">
                        <span>
                          <strong>{c.ticket_code}</strong> . {tv(c.category)} - {c.title}
                        </span>
                        <button
                          type="button"
                          className="hf-btn hf-btn-secondary hf-btn-sm"
                          onClick={() => navigate(`/warden/complaints/${c.id}`)}
                        >
                          {t('Open')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
