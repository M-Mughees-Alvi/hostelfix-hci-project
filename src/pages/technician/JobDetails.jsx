import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronLeft, ImagePlus } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ErrorBanner, LoadingState } from '../../components/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useOffline } from '../../context/OfflineContext';
import { useToast } from '../../context/ToastContext';
import {
  advanceComplaintStage,
  fetchComplaintById,
  formatFriendlyError
} from '../../services/api';

const STAGES = ['Reported', 'Assigned', 'Technician on the way', 'Under repair', 'Fixed'];

export function JobDetails() {
  const { id } = useParams();
  const { profile } = useAuth();
  const { lang, t, tv } = useLanguage();
  const { isOnline, enqueueAction } = useOffline();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('details'); // 'details' | 'progress'
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingStage, setPendingStage] = useState(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchComplaintById(id);
      setJob(data);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmStage = async () => {
    if (!pendingStage || !job) return;
    if (!isOnline) {
      enqueueAction({
        type: 'ADVANCE_STAGE',
        payload: {
          complaintId: job.id,
          nextStage: pendingStage,
          userId: profile?.id
        }
      });
      setJob((prev) => ({ ...prev, status: pendingStage }));
      setPendingStage(null);
      addToast(t('Offline: "{stage}" queued for sync.', { stage: tv(pendingStage) }));
      return;
    }

    setUpdating(true);
    setError('');
    try {
      await advanceComplaintStage({
        complaintId: job.id,
        nextStage: pendingStage,
        userId: profile?.id
      });
      addToast(
        t('Ticket {code} moved to "{stage}".', {
          code: job.ticket_code,
          stage: tv(pendingStage)
        })
      );
      setPendingStage(null);
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
      setPendingStage(null);
    } finally {
      setUpdating(false);
    }
  };

  const canOnWay = job?.status === 'Assigned';
  const canStartRepair = job?.status === 'Technician on the way';
  const canMarkFixed = job?.status === 'Under repair';
  const stageIdx = job ? STAGES.indexOf(job.status) : 0;

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <button
            type="button"
            className="back-link"
            onClick={() => navigate('/technician/jobs')}
          >
            <ChevronLeft size={15} className="hf-rtl-flip" />
            <span>{t('My Jobs')}</span>
          </button>
          <p className="eyebrow">{t('technicianWorkspace')}</p>
          <h1 className="page-title">{t('Job Details & Status Update')}</h1>
        </div>

        <div className="hf-tabs">
          <button
            type="button"
            className={`hf-tab ${tab === 'details' ? 'active' : ''}`}
            onClick={() => setTab('details')}
          >
            {t('Job Details')}
          </button>
          <button
            type="button"
            className={`hf-tab ${tab === 'progress' ? 'active' : ''}`}
            onClick={() => setTab('progress')}
          >
            {t('Progress')}
          </button>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={5} />
        ) : (
          job && (
            <div className="stack-lg">
              {tab === 'details' ? (
                <>
                  <section className="hf-card stack-md">
                    <div className="row-between">
                      <h2 style={{ margin: 0, fontSize: '1.125rem' }}>
                        {job.ticket_code} . {job.title}
                      </h2>
                      <StatusBadge value={job.status} />
                    </div>

                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                        {t('Location')}
                      </div>
                      <div>{job.location_label}</div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                        {t('Description')}
                      </div>
                      <div>{job.description || t('No additional notes.')}</div>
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
                          const url = job.photo_urls?.[idx];
                          return (
                            <div key={idx} className="hf-photo-slot">
                              {url ? (
                                <img src={url} alt={`Complaint evidence ${idx + 1}`} />
                              ) : (
                                <ImagePlus size={20} />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                        {t('Current status')}
                      </div>
                      <div>{tv(job.status)}</div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                        {t('Assigned date')}
                      </div>
                      <div>
                        {job.assigned_at
                          ? new Date(job.assigned_at).toLocaleString(lang === 'ur' ? 'ur-PK' : [], {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : new Date(job.created_at).toLocaleDateString(lang === 'ur' ? 'ur-PK' : [])}
                      </div>
                    </div>
                  </section>

                  <section className="hf-card stack-md">
                    <div>
                      <h2 className="hf-card-title" style={{ margin: 0 }}>
                        {t('Update progress')}
                      </h2>
                      <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                        {t('Only the next valid action is enabled.')}
                      </p>
                    </div>

                    <div className="stack-sm">
                      <button
                        type="button"
                        className={`hf-btn hf-btn-full ${canOnWay ? 'hf-btn-primary' : 'hf-btn-secondary'}`}
                        disabled={!canOnWay}
                        onClick={() => setPendingStage('Technician on the way')}
                      >
                        {t('On my way')}
                      </button>

                      <button
                        type="button"
                        className={`hf-btn hf-btn-full ${canStartRepair ? 'hf-btn-primary' : 'hf-btn-secondary'}`}
                        disabled={!canStartRepair}
                        onClick={() => setPendingStage('Under repair')}
                      >
                        {t('Start repair')}
                      </button>

                      <button
                        type="button"
                        className={`hf-btn hf-btn-full ${canMarkFixed ? 'hf-btn-primary' : 'hf-btn-secondary'}`}
                        disabled={!canMarkFixed}
                        onClick={() => navigate(`/technician/jobs/${job.id}/complete`)}
                      >
                        {t('Mark fixed')}
                      </button>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {t('Confirm before changing the status.')}
                    </p>
                  </section>
                </>
              ) : (
                <section className="hf-tracker-card">
                  <h2 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 700 }}>
                    {t('Shared 5-stage tracker')}
                  </h2>
                  <div className="hf-stepper">
                    {STAGES.map((stageName, idx) => {
                      const isDone =
                        idx < stageIdx || (job.status === 'Fixed' && idx === STAGES.length - 1);
                      const isCurrent = idx === stageIdx && job.status !== 'Fixed';
                      return (
                        <div
                          key={stageName}
                          className={`hf-step-row ${isDone ? 'done' : isCurrent ? 'current' : 'pending'}`}
                        >
                          <div className="hf-step-indicator-col">
                            <span className="hf-step-dot">
                              {isDone ? <Check size={12} strokeWidth={3} /> : null}
                            </span>
                          </div>
                          <div>
                            <p className="hf-step-title">{tv(stageName)}</p>
                            <p className="hf-step-sub">
                              {isDone ? t('Completed') : isCurrent ? t('Current stage') : t('Pending')}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )
        )}
      </main>

      <ConfirmModal
        open={Boolean(pendingStage)}
        title={t('Update status to "{stage}"?', { stage: tv(pendingStage) })}
        message={t('The resident will be notified immediately that {code} is now "{stage}".', {
          code: job?.ticket_code,
          stage: tv(pendingStage)
        })}
        confirmLabel="Confirm update"
        busy={updating}
        onConfirm={handleConfirmStage}
        onCancel={() => setPendingStage(null)}
      />
    </div>
  );
}
