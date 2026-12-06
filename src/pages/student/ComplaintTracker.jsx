import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronLeft, Star, Trash2 } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmModal } from '../../components/ConfirmModal';
import { ErrorBanner, LoadingState } from '../../components/StateViews';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  cancelComplaint,
  fetchComplaintById,
  formatFriendlyError,
  formatRelativeTime
} from '../../services/api';

const STAGES = [
  { key: 'Reported', doneText: 'Ticket submitted', pendingText: 'Waiting for review' },
  { key: 'Assigned', doneText: 'Technician allocated', pendingText: 'Pending assignment' },
  { key: 'Technician on the way', doneText: 'Technician en route', activeText: 'Waiting for technician', pendingText: 'Not started' },
  { key: 'Under repair', doneText: 'Repair completed', activeText: 'Work in progress', pendingText: 'Not started' },
  { key: 'Fixed', doneText: 'Issue resolved', pendingText: 'Not started' }
];

export function ComplaintTracker() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lang, t, tv } = useLanguage();
  const { addToast } = useToast();

  const [tab, setTab] = useState('details'); // 'details' | 'progress'
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchComplaintById(id);
      setComplaint(data);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    setBusy(true);
    try {
      await cancelComplaint(id);
      addToast(t('Complaint {code} cancelled.', { code: complaint?.ticket_code }));
      navigate('/student/complaints', { replace: true });
    } catch (err) {
      setError(formatFriendlyError(err));
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  const currentStageIdx = complaint
    ? STAGES.findIndex((s) => s.key === complaint.status)
    : 0;
  const photos = complaint?.photo_urls?.length ? complaint.photo_urls : [];
  const latestUpdate =
    complaint?.timeline?.[complaint.timeline.length - 1] || null;
  const existingFeedback = Array.isArray(complaint?.feedback)
    ? complaint.feedback[0]
    : complaint?.feedback;

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <button
            type="button"
            className="back-link"
            onClick={() => navigate('/student/complaints')}
          >
            <ChevronLeft size={15} className="hf-rtl-flip" />
            <span>{t('myComplaints')}</span>
          </button>
          <p className="eyebrow">{t('studentWorkspace')}</p>
          <h1 className="page-title">{t('Complaint Details & Tracker')}</h1>
        </div>

        <div className="hf-tabs">
          <button
            type="button"
            className={`hf-tab ${tab === 'details' ? 'active' : ''}`}
            onClick={() => setTab('details')}
          >
            {t('Details')}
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
          complaint && (
            <div className="stack-lg">
              {tab === 'details' && (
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
                    <div>{complaint.description || t('No extra description provided.')}</div>
                  </div>

                  {photos.length > 0 && (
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
                        {photos.map((url, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className="hf-photo-slot"
                            style={{ cursor: 'pointer', padding: 0 }}
                            onClick={() => setLightboxUrl(url)}
                            aria-label={`View photo ${idx + 1}`}
                          >
                            <img src={url} alt={`Complaint evidence ${idx + 1}`} />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                      {t('Assigned technician')}
                    </div>
                    <div>
                      {complaint.technician
                        ? `${complaint.technician.full_name}${
                            complaint.technicianSpecialty
                              ? ` . ${tv(complaint.technicianSpecialty)}`
                              : ''
                          }${complaint.eta_text ? ` (${complaint.eta_text})` : ''}`
                        : t('Pending warden assignment')}
                    </div>
                  </div>

                  <div className="row-wrap" style={{ paddingTop: '0.35rem' }}>
                    {complaint.status === 'Fixed' && !existingFeedback && (
                      <button
                        type="button"
                        className="hf-btn hf-btn-primary hf-btn-sm"
                        onClick={() => navigate(`/student/complaints/${complaint.id}/feedback`)}
                      >
                        <Star size={15} />
                        <span>{t('Rate resolution')}</span>
                      </button>
                    )}

                    {existingFeedback && (
                      <div
                        className="hf-alert hf-alert-success"
                        style={{ marginBottom: 0, width: '100%' }}
                      >
                        <span>
                          {t('You rated this repair {rating}/5 stars', {
                            rating: existingFeedback.rating
                          })}
                          {existingFeedback.comment ? ` - "${existingFeedback.comment}"` : ''}
                        </span>
                      </div>
                    )}

                    {complaint.status === 'Reported' && (
                      <button
                        type="button"
                        className="hf-btn hf-btn-secondary hf-btn-sm"
                        onClick={() => setConfirmDelete(true)}
                      >
                        <Trash2 size={14} />
                        <span>{t('Cancel complaint')}</span>
                      </button>
                    )}
                  </div>
                </section>
              )}

              {/* 5-Stage Progress Tracker */}
              <section className="hf-tracker-card" aria-label={t('Progress tracker')}>
                <h2 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 700 }}>
                  {t('Progress tracker')}
                </h2>

                <div className="hf-stepper">
                  {STAGES.map((stage, idx) => {
                    const isDone =
                      idx < currentStageIdx ||
                      (complaint.status === 'Fixed' && idx === STAGES.length - 1);
                    const isCurrent = idx === currentStageIdx && complaint.status !== 'Fixed';
                    const stateClass = isDone ? 'done' : isCurrent ? 'current' : 'pending';
                    const subLabel = isDone
                      ? stage.doneText
                      : isCurrent
                      ? stage.activeText || stage.doneText
                      : stage.pendingText;

                    return (
                      <div key={stage.key} className={`hf-step-row ${stateClass}`}>
                        <div className="hf-step-indicator-col">
                          <span className="hf-step-dot" aria-hidden="true">
                            {isDone ? <Check size={12} strokeWidth={3} /> : null}
                          </span>
                        </div>
                        <div>
                          <p className="hf-step-title">{tv(stage.key)}</p>
                          <p className="hf-step-sub">{t(subLabel)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Status & Updates */}
              <section className="hf-card stack-sm">
                <h2 className="hf-card-title" style={{ margin: 0 }}>
                  {t('Status and updates')}
                </h2>
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  {t('Last update: {time}', {
                    time: formatRelativeTime(complaint.updated_at, lang)
                  })}
                </div>
                <p style={{ margin: 0, fontWeight: 500 }}>
                  {latestUpdate?.message || t('Your complaint has been logged and is awaiting review.')}
                </p>

                {complaint.timeline?.length > 1 && (
                  <div
                    style={{
                      marginTop: '0.65rem',
                      paddingTop: '0.65rem',
                      borderTop: '1px solid var(--border-card)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem'
                    }}
                  >
                    {complaint.timeline.map((ev) => (
                      <div
                        key={ev.id}
                        className="row-between"
                        style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}
                      >
                        <span>
                          <strong>{tv(ev.stage)}:</strong> {ev.message}
                        </span>
                        <span>{formatRelativeTime(ev.created_at, lang)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )
        )}
      </main>

      <ConfirmModal
        open={confirmDelete}
        title="Cancel this complaint?"
        message="This will permanently remove your unassigned complaint. You can submit a new ticket anytime."
        confirmLabel="Yes, cancel complaint"
        danger
        busy={busy}
        onConfirm={handleCancel}
        onCancel={() => setConfirmDelete(false)}
      />

      {lightboxUrl && (
        <div
          className="hf-modal-backdrop"
          onClick={() => setLightboxUrl('')}
          role="dialog"
          aria-modal="true"
        >
          <div style={{ maxWidth: '42rem', width: '100%' }}>
            <img
              src={lightboxUrl}
              alt="Enlarged complaint attachment"
              style={{ width: '100%', borderRadius: '14px' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
