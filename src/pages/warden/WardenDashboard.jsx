import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import {
  ClipboardListSolidIcon,
  WardenFixedIcon,
  WardenReportedIcon
} from '../../components/DashboardIcons';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/StateViews';
import { useLanguage } from '../../context/LanguageContext';
import { fetchComplaints, formatFriendlyError } from '../../services/api';

export function WardenDashboard() {
  const { lang, t, tv } = useLanguage();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchComplaints();
      setComplaints(data);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const reportedCount = complaints.filter((c) => c.status === 'Reported').length;
  const assignedCount = complaints.filter(
    (c) =>
      c.status === 'Assigned' ||
      c.status === 'Technician on the way' ||
      c.status === 'Under repair'
  ).length;
  const fixedCount = complaints.filter((c) => c.status === 'Fixed').length;
  const recent = complaints.slice(0, 6);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <p className="eyebrow">{t('wardenWorkspace')}</p>
          <h1 className="page-title">{t('wardenDashboard')}</h1>
        </div>

        <div className="stack-lg">
          <section className="grid-3" aria-label={t('wardenDashboard')}>
            <button
              type="button"
              className="hf-dash-card featured"
              onClick={() => navigate('/warden/queue?status=Reported')}
            >
              <div className="hf-dash-icon-box">
                <WardenReportedIcon size={78} />
              </div>
              <div className="hf-dash-body">
                <h2 className="hf-dash-title">{t('Reported')}</h2>
                <p className="hf-dash-subtitle">
                  {lang === 'ur'
                    ? t('{count} new / open complaints', { count: reportedCount })
                    : `${reportedCount} new / open complaint${reportedCount === 1 ? '' : 's'}`}
                </p>
              </div>
            </button>

            <button
              type="button"
              className="hf-dash-card"
              onClick={() => navigate('/warden/queue?status=Assigned')}
            >
              <div className="hf-dash-icon-box">
                <ClipboardListSolidIcon size={78} />
              </div>
              <div className="hf-dash-body">
                <h2 className="hf-dash-title">{t('Assigned')}</h2>
                <p className="hf-dash-subtitle">
                  {lang === 'ur'
                    ? t('{count} assigned complaints', { count: assignedCount })
                    : `${assignedCount} assigned complaint${assignedCount === 1 ? '' : 's'}`}
                </p>
              </div>
            </button>

            <button
              type="button"
              className="hf-dash-card"
              onClick={() => navigate('/warden/monitoring')}
            >
              <div className="hf-dash-icon-box">
                <WardenFixedIcon size={78} />
              </div>
              <div className="hf-dash-body">
                <h2 className="hf-dash-title">{t('Fixed')}</h2>
                <p className="hf-dash-subtitle">
                  {lang === 'ur'
                    ? t('{count} completed repairs', { count: fixedCount })
                    : `${fixedCount} completed repair${fixedCount === 1 ? '' : 's'}`}
                </p>
              </div>
            </button>
          </section>

          <ErrorBanner message={error} onRetry={load} />

          {loading ? (
            <LoadingState rows={4} />
          ) : recent.length === 0 ? (
            <EmptyState
              title="No complaints in queue"
              description="Submitted resident complaints will appear here for review and technician assignment."
            />
          ) : (
            <section className="hf-table-card">
              <div className="hf-table-card-head">
                <div className="hf-table-card-head-left">
                  <div className="hf-header-counts" aria-label={t('Recent complaints')}>
                    <span className="hf-orange-pill">{t('Reported: {count}', { count: reportedCount })}</span>
                    <span className="hf-orange-pill">{t('Assigned: {count}', { count: assignedCount })}</span>
                    <span className="hf-orange-pill">{t('Fixed: {count}', { count: fixedCount })}</span>
                  </div>
                  <h2>{t('Recent complaints')}</h2>
                </div>
              </div>
              <div className="hf-table-scroll">
                <table className="hf-table">
                  <thead>
                    <tr>
                      <th>{t('TICKET')}</th>
                      <th>{t('CATEGORY')}</th>
                      <th>{t('STATUS')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((c) => (
                      <tr
                        key={c.id}
                        className="clickable"
                        onClick={() => navigate(`/warden/complaints/${c.id}`)}
                      >
                        <td className="hf-ticket-code">{c.ticket_code}</td>
                        <td>{tv(c.category)}</td>
                        <td>
                          <StatusBadge value={c.status} />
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
