import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import {
  ClipboardListSolidIcon,
  TechAvailabilityIcon,
  TechInProgressIcon
} from '../../components/DashboardIcons';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { fetchComplaints, formatFriendlyError } from '../../services/api';

const PRIORITY_RANK = { Urgent: 0, High: 1, Normal: 2, Low: 3 };

export function TechnicianDashboard() {
  const { profile } = useAuth();
  const { lang, t, tv } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [jobs, setJobs] = useState([]);
  const [filter, setFilter] = useState('active'); // 'active' | 'all'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isJobsRoute = location.pathname === '/technician/jobs';

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchComplaints({ technicianId: profile.id });
      const sorted = [...data].sort((a, b) => {
        const pa = PRIORITY_RANK[a.priority] ?? 2;
        const pb = PRIORITY_RANK[b.priority] ?? 2;
        if (pa !== pb) return pa - pb;
        return new Date(b.created_at) - new Date(a.created_at);
      });
      setJobs(sorted);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const techProfile = Array.isArray(profile?.technician_profile)
    ? profile.technician_profile[0]
    : profile?.technician_profile;

  const activeJobs = jobs.filter((j) => j.status !== 'Fixed');
  const fixedJobsCount = jobs.filter((j) => j.status === 'Fixed').length;
  const inProgressCount = jobs.filter(
    (j) => j.status === 'Technician on the way' || j.status === 'Under repair'
  ).length;
  const visibleJobs = filter === 'active' ? activeJobs : jobs;

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <p className="eyebrow">{t('technicianWorkspace')}</p>
          <h1 className="page-title">
            {isJobsRoute ? t('Assigned Jobs') : t('techDashboard')}
          </h1>
        </div>

        <div className="stack-lg">
          {!isJobsRoute && (
            <section className="grid-3" aria-label={t('techDashboard')}>
              <button
                type="button"
                className="hf-dash-card featured"
                onClick={() => navigate('/technician/jobs')}
              >
                <div className="hf-dash-icon-box">
                  <ClipboardListSolidIcon size={78} />
                </div>
                <div className="hf-dash-body">
                  <h2 className="hf-dash-title">{t('Assigned jobs')}</h2>
                  <p className="hf-dash-subtitle">
                    {lang === 'ur'
                      ? t('{count} jobs assigned today', { count: activeJobs.length })
                      : `${activeJobs.length} job${activeJobs.length === 1 ? '' : 's'} assigned today`}
                  </p>
                </div>
              </button>

              <button
                type="button"
                className="hf-dash-card"
                onClick={() => {
                  if (activeJobs[0]) navigate(`/technician/jobs/${activeJobs[0].id}`);
                }}
              >
                <div className="hf-dash-icon-box">
                  <TechInProgressIcon size={78} />
                </div>
                <div className="hf-dash-body">
                  <h2 className="hf-dash-title">{t('In progress')}</h2>
                  <p className="hf-dash-subtitle">
                    {lang === 'ur'
                      ? t('{count} repairs underway', { count: inProgressCount })
                      : `${inProgressCount} repair${inProgressCount === 1 ? '' : 's'} underway`}
                  </p>
                </div>
              </button>

              <button
                type="button"
                className="hf-dash-card"
                onClick={() => navigate('/technician/availability')}
              >
                <div className="hf-dash-icon-box">
                  <TechAvailabilityIcon size={78} />
                </div>
                <div className="hf-dash-body">
                  <h2 className="hf-dash-title">{t('My availability')}</h2>
                  <p className="hf-dash-subtitle">
                    {tv(techProfile?.availability || 'Available')}:{' '}
                    {techProfile?.shift_start || '10:00'}-{techProfile?.shift_end || '16:00'}
                  </p>
                </div>
              </button>
            </section>
          )}

          {isJobsRoute && (
            <div className="hf-tabs" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={`hf-tab ${filter === 'active' ? 'active' : ''}`}
                onClick={() => setFilter('active')}
              >
                {t('Active jobs ({count})', { count: activeJobs.length })}
              </button>
              <button
                type="button"
                className={`hf-tab ${filter === 'all' ? 'active' : ''}`}
                onClick={() => setFilter('all')}
              >
                {t('All history ({count})', { count: jobs.length })}
              </button>
            </div>
          )}

          <ErrorBanner message={error} onRetry={load} />

          {loading ? (
            <LoadingState rows={4} />
          ) : visibleJobs.length === 0 ? (
            <EmptyState
              title="No assigned jobs right now"
              description="Once the warden assigns a repair ticket to you, it will appear here in priority order."
            />
          ) : (
            <section className="hf-table-card">
              <div className="hf-table-card-head">
                <div className="hf-table-card-head-left">
                  <div className="hf-header-counts" aria-label={t('Priority job list')}>
                    <span className="hf-orange-pill">{t('Assigned: {count}', { count: activeJobs.length })}</span>
                    <span className="hf-orange-pill">{t('In Progress: {count}', { count: inProgressCount })}</span>
                    <span className="hf-orange-pill">{t('Fixed: {count}', { count: fixedJobsCount })}</span>
                  </div>
                  <h2>{t('Priority job list')}</h2>
                </div>
              </div>
              <div className="hf-table-scroll">
                <table className="hf-table">
                  <thead>
                    <tr>
                      <th>{t('TICKET')}</th>
                      <th>{t('CATEGORY')}</th>
                      <th>{t('LOCATION')}</th>
                      <th>{t('STATUS')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleJobs.map((job) => (
                      <tr
                        key={job.id}
                        className="clickable"
                        onClick={() => navigate(`/technician/jobs/${job.id}`)}
                      >
                        <td className="hf-ticket-code">{job.ticket_code}</td>
                        <td>{tv(job.category)}</td>
                        <td>{job.location_label}</td>
                        <td>
                          <StatusBadge value={job.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
