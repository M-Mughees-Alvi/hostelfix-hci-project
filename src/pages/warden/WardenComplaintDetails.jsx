import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ImagePlus } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { StatusBadge } from '../../components/StatusBadge';
import { ErrorBanner, LoadingState } from '../../components/StateViews';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchComplaintById,
  formatFriendlyError,
  formatRelativeTime,
  updateComplaintPriority
} from '../../services/api';

export function WardenComplaintDetails() {
  const { id } = useParams();
  const { lang, t, tv } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState(null);
  const [priority, setPriority] = useState('Normal');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchComplaintById(id);
      setComplaint(data);
      setPriority(data.priority || 'Normal');
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePriorityChange = async (nextPriority) => {
    setPriority(nextPriority);
    try {
      await updateComplaintPriority(id, nextPriority);
      addToast(t('Priority updated to {priority}.', { priority: tv(nextPriority) }));
    } catch (err) {
      setError(formatFriendlyError(err));
    }
  };

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <button
            type="button"
            className="back-link"
            onClick={() => navigate('/warden/queue')}
          >
            <ChevronLeft size={15} className="hf-rtl-flip" />
            <span>{t('Complaint Queue')}</span>
          </button>
          <p className="eyebrow">{t('wardenWorkspace')}</p>
          <h1 className="page-title">{t('Complaint Details')}</h1>
        </div>

        <div className="hf-tabs">
          <button type="button" className="hf-tab active">
            {t('Details')}
          </button>
          <button
            type="button"
            className="hf-tab"
            onClick={() => navigate(`/warden/complaints/${id}/assign`)}
          >
            {t('Assign Technician')}
          </button>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={5} />
        ) : (
          complaint && (
            <div className="stack-lg">
              <section className="hf-card stack-md">
                <div className="row-between">
                  <h2 style={{ margin: 0, fontSize: '1.125rem' }}>
                    {complaint.ticket_code} . {complaint.title}
                  </h2>
                  <StatusBadge value={complaint.status} />
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    {t('Location')}
                  </div>
                  <div>{complaint.location_label}</div>
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    {t('Description')}
                  </div>
                  <div>{complaint.description || t('No description provided.')}</div>
                </div>

                <div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '0.45rem'
                    }}
                  >
                    {t('Photos')}
                  </div>
                  <div className="hf-photo-grid">
                    {[0, 1, 2].map((idx) => {
                      const url = complaint.photo_urls?.[idx];
                      return (
                        <div key={idx} className="hf-photo-slot">
                          {url ? <img src={url} alt={`Evidence ${idx + 1}`} /> : <ImagePlus size={20} />}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="hf-field">
                  <label className="hf-label" htmlFor="wd-priority">
                    {t('Priority')}
                  </label>
                  <select
                    id="wd-priority"
                    className="hf-select"
                    value={priority}
                    onChange={(e) => handlePriorityChange(e.target.value)}
                  >
                    <option value="Low">{tv('Low')}</option>
                    <option value="Normal">{tv('Normal')}</option>
                    <option value="High">{tv('High')}</option>
                    <option value="Urgent">{tv('Urgent')}</option>
                  </select>
                </div>
              </section>

              <section className="hf-card stack-md">
                <div>
                  <h2 className="hf-card-title" style={{ margin: 0 }}>
                    {t('Warden actions')}
                  </h2>
                  <p style={{ margin: '0.35rem 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    {t('Review details before assigning.')}
                    <br />
                    {t('See workload and technician availability.')}
                  </p>
                </div>

                <button
                  type="button"
                  className="hf-btn hf-btn-primary hf-btn-full"
                  disabled={complaint.status === 'Fixed'}
                  onClick={() => navigate(`/warden/complaints/${id}/assign`)}
                >
                  {complaint.assigned_technician_id
                    ? t('Reassign technician')
                    : t('Assign technician')}
                </button>
              </section>

              <section className="hf-card stack-sm">
                <h2 className="hf-card-title" style={{ margin: 0 }}>
                  {t('Timeline / updates')}
                </h2>
                {complaint.timeline?.map((ev) => (
                  <div
                    key={ev.id}
                    className="row-between"
                    style={{ fontSize: '0.875rem', padding: '0.3rem 0' }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          backgroundColor: 'var(--accent-primary)',
                          display: 'inline-block'
                        }}
                      />
                      <strong>{formatRelativeTime(ev.created_at, lang)}</strong>
                    </span>
                    <span>{ev.message}</span>
                  </div>
                ))}
              </section>
            </div>
          )
        )}
      </main>
    </div>
  );
}
