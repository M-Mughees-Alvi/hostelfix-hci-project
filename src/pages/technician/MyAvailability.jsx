import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { ErrorBanner } from '../../components/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { formatFriendlyError, updateMyTechnicianSchedule } from '../../services/api';

const TIME_SLOTS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '20:00'];

export function MyAvailability() {
  const { profile, refreshProfile } = useAuth();
  const { t, tv } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const techProfile = Array.isArray(profile?.technician_profile)
    ? profile.technician_profile[0]
    : profile?.technician_profile;

  const [availability, setAvailability] = useState('Available');
  const [shiftStart, setShiftStart] = useState('10:00');
  const [shiftEnd, setShiftEnd] = useState('16:00');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!techProfile) return;
    setAvailability(techProfile.availability || 'Available');
    setShiftStart(techProfile.shift_start || '10:00');
    setShiftEnd(techProfile.shift_end || '16:00');
    setNote(techProfile.availability_note || '');
  }, [techProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!profile?.id) return;
    setSaving(true);
    setError('');
    try {
      await updateMyTechnicianSchedule(profile.id, {
        availability,
        shift_start: shiftStart,
        shift_end: shiftEnd,
        availability_note: note.trim()
      });
      await refreshProfile();
      addToast(t('Availability schedule updated.'));
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setSaving(false);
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
            onClick={() => navigate('/technician')}
          >
            <ChevronLeft size={15} className="hf-rtl-flip" />
            <span>{t('Dashboard')}</span>
          </button>
          <p className="eyebrow">{t('technicianWorkspace')}</p>
          <h1 className="page-title">{t('My Availability / Schedule')}</h1>
        </div>

        <ErrorBanner message={error} />

        <form onSubmit={handleSave} className="stack-lg">
          <section className="hf-card stack-md">
            <h2 className="hf-card-title" style={{ margin: 0 }}>
              {t('Update your working status')}
            </h2>

            <div className="hf-field">
              <label className="hf-label" htmlFor="av-status">
                {t('Current status')}
              </label>
              <select
                id="av-status"
                className="hf-select"
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
              >
                <option value="Available">{tv('Available')}</option>
                <option value="Busy">{tv('Busy')}</option>
                <option value="Off duty">{tv('Off duty')}</option>
              </select>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                {t('Specialty')}
              </div>
              <div>{tv(techProfile?.specialty || 'Plumbing')}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                {t('Service location')}
              </div>
              <div>{techProfile?.service_location || t('Maintenance Office A')}</div>
            </div>
          </section>

          <section className="hf-card stack-md">
            <div className="grid-2">
              <div className="hf-field">
                <label className="hf-label" htmlFor="av-start">
                  {t('Start time')}
                </label>
                <select
                  id="av-start"
                  className="hf-select"
                  value={shiftStart}
                  onChange={(e) => setShiftStart(e.target.value)}
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="av-end">
                  {t('End time')}
                </label>
                <select
                  id="av-end"
                  className="hf-select"
                  value={shiftEnd}
                  onChange={(e) => setShiftEnd(e.target.value)}
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="hf-field">
              <label className="hf-label" htmlFor="av-note">
                {t('Availability note')}
              </label>
              <input
                id="av-note"
                type="text"
                className="hf-input"
                placeholder={t('Optional note')}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div>
              <button type="submit" className="hf-btn hf-btn-primary hf-btn-sm" disabled={saving}>
                {saving ? t('Saving...') : t('Save schedule')}
              </button>
            </div>
          </section>
        </form>
      </main>
    </div>
  );
}
