import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, Star } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { StatusBadge } from '../../components/StatusBadge';
import { ErrorBanner, LoadingState } from '../../components/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchComplaintById,
  formatFriendlyError,
  submitResolutionFeedback
} from '../../services/api';

export function ResolutionFeedback() {
  const { id } = useParams();
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState(null);
  const [rating, setRating] = useState(4);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchComplaintById(id)
      .then((data) => setComplaint(data))
      .catch((err) => setError(formatFriendlyError(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) {
      setError(t('Please select a 1 to 5 star rating.'));
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await submitResolutionFeedback({
        complaintId: id,
        studentId: profile.id,
        rating,
        comment
      });
      addToast(t('Thank you! Your repair feedback has been recorded.'));
      navigate(`/student/complaints/${id}`, { replace: true });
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
          <p className="eyebrow">{t('studentWorkspace')}</p>
          <h1 className="page-title">{t('Resolution Feedback')}</h1>
        </div>

        <ErrorBanner message={error} />

        {loading ? (
          <LoadingState rows={3} />
        ) : (
          <section className="hf-card stack-md">
            <h2 className="hf-card-title" style={{ margin: 0 }}>
              {t('Rate your completed repair')}
            </h2>

            <div className="row-wrap">
              <strong>{t('Ticket {code}', { code: complaint?.ticket_code })}</strong>
              <StatusBadge value={complaint?.status || 'Fixed'} />
            </div>

            <form onSubmit={handleSubmit} className="stack-md">
              <div>
                <div className="hf-label" style={{ marginBottom: '0.45rem' }}>
                  {t('How satisfied are you?')}
                </div>
                <div className="row-wrap" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((num) => {
                    const filled = num <= rating;
                    return (
                      <button
                        key={num}
                        type="button"
                        role="radio"
                        aria-checked={rating === num}
                        aria-label={`${num} star${num > 1 ? 's' : ''}`}
                        onClick={() => setRating(num)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: '0.25rem',
                          cursor: 'pointer',
                          color: filled ? '#C59341' : 'var(--text-muted)'
                        }}
                      >
                        <Star
                          size={30}
                          fill={filled ? '#C59341' : 'none'}
                          strokeWidth={1.8}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="fb-comment">
                  {t('Comments (optional)')}
                </label>
                <textarea
                  id="fb-comment"
                  className="hf-textarea"
                  placeholder={t('Write a short comment')}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>

              {complaint?.status !== 'Fixed' && (
                <div className="hf-field-error">
                  <AlertCircle size={14} /> {t('Rating becomes available once the ticket reaches Fixed.')}
                </div>
              )}

              <div className="row-wrap">
                <button
                  type="submit"
                  className="hf-btn hf-btn-primary hf-btn-sm"
                  disabled={submitting || complaint?.status !== 'Fixed'}
                >
                  {submitting ? t('Submitting...') : t('Submit feedback')}
                </button>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => navigate(`/student/complaints/${id}`)}
                >
                  {t('Skip')}
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
