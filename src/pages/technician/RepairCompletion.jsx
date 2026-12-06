import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ImagePlus } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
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

export function RepairCompletion() {
  const { id } = useParams();
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { isOnline, enqueueAction } = useOffline();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [job, setJob] = useState(null);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState([]);
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchComplaintById(id)
      .then((data) => setJob(data))
      .catch((err) => setError(formatFriendlyError(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePhotoSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remaining = Math.max(0, 3 - photos.length);
    const additions = files.slice(0, remaining).map((file) => ({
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!confirmed || !job) return;

    if (!isOnline) {
      enqueueAction({
        type: 'ADVANCE_STAGE',
        payload: {
          complaintId: job.id,
          nextStage: 'Fixed',
          repairNotes: notes.trim(),
          userId: profile?.id
        }
      });
      addToast(t('Offline: Completion for {code} queued.', { code: job.ticket_code }));
      navigate('/technician', { replace: true });
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await advanceComplaintStage({
        complaintId: job.id,
        nextStage: 'Fixed',
        repairNotes: notes.trim(),
        completionPhotoFiles: photos.map((p) => p.file),
        userId: profile?.id
      });
      addToast(t('Job {code} marked as Fixed.', { code: job.ticket_code }));
      navigate('/technician', { replace: true });
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setSubmitting(false);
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
            onClick={() => navigate(`/technician/jobs/${id}`)}
          >
            <ChevronLeft size={15} className="hf-rtl-flip" />
            <span>{t('Job details')}</span>
          </button>
          <p className="eyebrow">{t('technicianWorkspace')}</p>
          <h1 className="page-title">{t('Repair Completion')}</h1>
        </div>

        <ErrorBanner message={error} />

        {loading ? (
          <LoadingState rows={3} />
        ) : (
          <form onSubmit={handleSubmit} className="stack-lg">
            <section className="hf-card stack-md">
              <h2 className="hf-card-title" style={{ margin: 0 }}>
                {t('Complete job {code}', { code: job?.ticket_code })}
              </h2>
              <div className="hf-field">
                <label className="hf-label" htmlFor="rc-notes">
                  {t('Repair notes')}
                </label>
                <textarea
                  id="rc-notes"
                  className="hf-textarea"
                  placeholder={t('Describe the work completed')}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </section>

            <section className="hf-card stack-md">
              <h2 className="hf-card-title" style={{ margin: 0 }}>
                {t('Completion photo (optional)')}
              </h2>

              <div className="hf-photo-grid">
                {[0, 1, 2].map((slotIdx) => {
                  const photo = photos[slotIdx];
                  return (
                    <div key={slotIdx} className="hf-photo-slot">
                      {photo ? (
                        <>
                          <img src={photo.preview} alt={`Completion photo ${slotIdx + 1}`} />
                          <button
                            type="button"
                            className="hf-photo-remove"
                            onClick={() => removePhoto(slotIdx)}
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
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  disabled={photos.length >= 3}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {t('Upload photo')}
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={handlePhotoSelect}
              />
            </section>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              <span>{t('I confirm the repair is complete')}</span>
            </label>

            <div>
              <button
                type="submit"
                className="hf-btn hf-btn-primary"
                disabled={!confirmed || submitting}
              >
                {submitting ? t('Completing...') : t('Confirm mark fixed')}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
