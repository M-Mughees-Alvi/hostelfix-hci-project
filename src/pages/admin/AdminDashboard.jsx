import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import {
  AdminOccupancyIcon,
  AdminStaffAccessIcon,
  AdminStructureIcon
} from '../../components/DashboardIcons';
import { ErrorBanner, LoadingState } from '../../components/StateViews';
import { useLanguage } from '../../context/LanguageContext';
import {
  fetchAllProfiles,
  fetchHostelStructure,
  formatFriendlyError
} from '../../services/api';

export function AdminDashboard() {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    buildings: 0,
    rooms: 0,
    allocatedStudents: 0,
    wardens: 0,
    technicians: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [struct, profiles] = await Promise.all([
        fetchHostelStructure(),
        fetchAllProfiles()
      ]);
      setStats({
        buildings: struct.buildings.length,
        rooms: struct.rooms.length,
        allocatedStudents: profiles.filter((p) => p.role === 'student' && p.room_id).length,
        wardens: profiles.filter((p) => p.role === 'warden').length,
        technicians: profiles.filter((p) => p.role === 'technician').length
      });
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <p className="eyebrow">{t('adminWorkspace')}</p>
          <h1 className="page-title">{t('adminDashboard')}</h1>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={3} />
        ) : (
          <div className="stack-lg">
            <section className="grid-3" aria-label={t('adminDashboard')}>
              <button
                type="button"
                className="hf-dash-card featured"
                onClick={() => navigate('/admin/buildings')}
              >
                <div className="hf-dash-icon-box">
                  <AdminStructureIcon size={78} />
                </div>
                <div className="hf-dash-body">
                  <h2 className="hf-dash-title">{t('Hostel structure')}</h2>
                  <p className="hf-dash-subtitle">
                    {lang === 'ur'
                      ? t('{buildings} buildings . {rooms} rooms', {
                          buildings: stats.buildings,
                          rooms: stats.rooms
                        })
                      : `${stats.buildings} buildings . ${stats.rooms} rooms`}
                  </p>
                </div>
              </button>

              <button
                type="button"
                className="hf-dash-card"
                onClick={() => navigate('/admin/occupancy')}
              >
                <div className="hf-dash-icon-box">
                  <AdminOccupancyIcon size={78} />
                </div>
                <div className="hf-dash-body">
                  <h2 className="hf-dash-title">{t('Occupancy')}</h2>
                  <p className="hf-dash-subtitle">
                    {lang === 'ur'
                      ? t('{count} allocated students', { count: stats.allocatedStudents })
                      : `${stats.allocatedStudents} allocated student${stats.allocatedStudents === 1 ? '' : 's'}`}
                  </p>
                </div>
              </button>

              <button
                type="button"
                className="hf-dash-card"
                onClick={() => navigate('/admin/users')}
              >
                <div className="hf-dash-icon-box">
                  <AdminStaffAccessIcon size={78} />
                </div>
                <div className="hf-dash-body">
                  <h2 className="hf-dash-title">{t('Staff and access')}</h2>
                  <p className="hf-dash-subtitle">
                    {lang === 'ur'
                      ? t('{wardens} wardens . {technicians} technicians', {
                          wardens: stats.wardens,
                          technicians: stats.technicians
                        })
                      : `${stats.wardens} warden${stats.wardens === 1 ? '' : 's'} . ${stats.technicians} technician${stats.technicians === 1 ? '' : 's'}`}
                  </p>
                </div>
              </button>
            </section>

            <section className="hf-card stack-md">
              <h2 className="hf-card-title" style={{ margin: 0 }}>
                {t('Administrative shortcuts')}
              </h2>
              <div className="row-wrap">
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => navigate('/admin/buildings')}
                >
                  {t('Manage buildings and floors')}
                </button>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => navigate('/admin/rooms')}
                >
                  {t('Rooms and common areas')}
                </button>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => navigate('/admin/occupancy')}
                >
                  {t('Allocate students')}
                </button>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => navigate('/admin/users')}
                >
                  {t('Edit roles')}
                </button>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => navigate('/admin/technicians')}
                >
                  {t('Technician schedules')}
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
