import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/StateViews';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  adminCreateUser,
  adminUpdateTechnicianProfile,
  fetchTechniciansWithWorkload,
  formatFriendlyError
} from '../../services/api';

export function TechnicianProfiles() {
  const { t, tv } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('profiles'); // 'profiles' | 'schedules'
  const [techs, setTechs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editTech, setEditTech] = useState(null);
  const [specialty, setSpecialty] = useState('Plumbing');
  const [serviceLocation, setServiceLocation] = useState('Maintenance Office A');
  const [availability, setAvailability] = useState('Available');
  const [shiftStart, setShiftStart] = useState('09:00');
  const [shiftEnd, setShiftEnd] = useState('17:00');

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRegId, setNewRegId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchTechniciansWithWorkload();
      setTechs(data);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openEditor = (tech) => {
    setEditTech(tech);
    setSpecialty(tech.techInfo?.specialty || 'Plumbing');
    setServiceLocation(tech.techInfo?.service_location || 'Maintenance Office A');
    setAvailability(tech.techInfo?.availability || 'Available');
    setShiftStart(tech.techInfo?.shift_start || '09:00');
    setShiftEnd(tech.techInfo?.shift_end || '17:00');
  };

  const handleSaveTech = async (e) => {
    e.preventDefault();
    if (!editTech) return;
    setBusy(true);
    try {
      await adminUpdateTechnicianProfile(editTech.id, {
        specialty,
        service_location: serviceLocation.trim(),
        availability,
        shift_start: shiftStart,
        shift_end: shiftEnd
      });
      addToast(t('Updated profile for {name}.', { name: editTech.full_name }));
      setEditTech(null);
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAddTech = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await adminCreateUser({
        fullName: newName,
        email: newEmail,
        password: newPassword,
        registrationId: newRegId,
        role: 'technician',
        specialty,
        serviceLocation,
        shiftStart,
        shiftEnd
      });
      addToast(t('Technician {name} added.', { name: newName }));
      setAddOpen(false);
      setNewName('');
      setNewEmail('');
      setNewRegId('');
      setNewPassword('');
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <button type="button" className="back-link" onClick={() => navigate('/admin')}>
            <ChevronLeft size={15} className="hf-rtl-flip" />
            <span>{t('Dashboard')}</span>
          </button>
          <p className="eyebrow">{t('adminWorkspace')}</p>
          <h1 className="page-title">{t('Technician Profiles & Schedules')}</h1>
        </div>

        <div className="hf-tabs">
          <button
            type="button"
            className={`hf-tab ${tab === 'profiles' ? 'active' : ''}`}
            onClick={() => setTab('profiles')}
          >
            {t('Profiles')}
          </button>
          <button
            type="button"
            className={`hf-tab ${tab === 'schedules' ? 'active' : ''}`}
            onClick={() => setTab('schedules')}
          >
            {t('Schedules')}
          </button>
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <button
            type="button"
            className="hf-btn hf-btn-primary hf-btn-sm"
            onClick={() => setAddOpen(true)}
          >
            {t('+ Add technician')}
          </button>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : techs.length === 0 ? (
          <EmptyState
            title="No technician profiles found"
            description="Add a technician account to assign repairs and manage shift schedules."
          />
        ) : (
          <div className="stack-lg">
            <section className="hf-table-card">
              <div className="hf-table-card-head">
                <h2>{t('Maintenance staff')}</h2>
              </div>
              <div className="hf-table-scroll">
                <table className="hf-table">
                  <thead>
                    <tr>
                      <th>{t('TECHNICIAN')}</th>
                      <th>{t('SPECIALTY')}</th>
                      <th>{tab === 'schedules' ? t('SERVICE OFFICE') : t('WORKING HOURS')}</th>
                      <th>{t('AVAILABILITY')}</th>
                      <th>{t('ACTION')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {techs.map((tech) => (
                      <tr key={tech.id}>
                        <td className="hf-ticket-code">{tech.full_name}</td>
                        <td>{tv(tech.techInfo?.specialty || 'General')}</td>
                        <td>
                          {tab === 'schedules'
                            ? tech.techInfo?.service_location || t('Maintenance Office A')
                            : `${tech.techInfo?.shift_start || '09:00'} - ${tech.techInfo?.shift_end || '17:00'}`}
                        </td>
                        <td>
                          <StatusBadge value={tech.techInfo?.availability || 'Available'} />
                        </td>
                        <td>
                          <div className="row-wrap" style={{ justifyContent: 'center' }}>
                            <button
                              type="button"
                              className="hf-btn hf-btn-secondary hf-btn-sm"
                              onClick={() => openEditor(tech)}
                            >
                              {t('Edit')}
                            </button>
                            <button
                              type="button"
                              className="hf-btn hf-btn-secondary hf-btn-sm"
                              onClick={() => openEditor(tech)}
                            >
                              {t('Schedule')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section
              className="hf-card"
              style={{ backgroundColor: 'var(--secondary-icon-box)' }}
            >
              <h2 className="hf-card-title" style={{ marginBottom: '0.25rem' }}>
                {t('Profile editing')}
              </h2>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                {t('Set specialty, assigned service location, hours and schedule.')}
              </p>
            </section>
          </div>
        )}
      </main>

      {editTech && (
        <div className="hf-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hf-modal">
            <h3 className="hf-modal-title">{t('Edit {name}', { name: editTech.full_name })}</h3>
            <form onSubmit={handleSaveTech} className="stack-md">
              <div className="grid-2">
                <div className="hf-field">
                  <label className="hf-label" htmlFor="tp-spec">
                    {t('Specialty')}
                  </label>
                  <select
                    id="tp-spec"
                    className="hf-select"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                  >
                    <option value="Plumbing">{tv('Plumbing')}</option>
                    <option value="Electrical">{tv('Electrical')}</option>
                    <option value="Carpentry">{tv('Carpentry')}</option>
                    <option value="Cleaning">{tv('Cleaning')}</option>
                    <option value="AC / Fan">{tv('AC / Fan')}</option>
                    <option value="IT Support">{tv('IT Support')}</option>
                  </select>
                </div>
                <div className="hf-field">
                  <label className="hf-label" htmlFor="tp-avail">
                    {t('Availability')}
                  </label>
                  <select
                    id="tp-avail"
                    className="hf-select"
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                  >
                    <option value="Available">{tv('Available')}</option>
                    <option value="Busy">{tv('Busy')}</option>
                    <option value="Off duty">{tv('Off duty')}</option>
                  </select>
                </div>
              </div>
              <div className="hf-field">
                <label className="hf-label" htmlFor="tp-loc">
                  {t('Service location')}
                </label>
                <input
                  id="tp-loc"
                  className="hf-input"
                  value={serviceLocation}
                  onChange={(e) => setServiceLocation(e.target.value)}
                />
              </div>
              <div className="grid-2">
                <div className="hf-field">
                  <label className="hf-label" htmlFor="tp-start">
                    {t('Shift start')}
                  </label>
                  <input
                    id="tp-start"
                    className="hf-input"
                    value={shiftStart}
                    onChange={(e) => setShiftStart(e.target.value)}
                  />
                </div>
                <div className="hf-field">
                  <label className="hf-label" htmlFor="tp-end">
                    {t('Shift end')}
                  </label>
                  <input
                    id="tp-end"
                    className="hf-input"
                    value={shiftEnd}
                    onChange={(e) => setShiftEnd(e.target.value)}
                  />
                </div>
              </div>
              <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => setEditTech(null)}
                >
                  {t('Cancel')}
                </button>
                <button type="submit" className="hf-btn hf-btn-primary hf-btn-sm" disabled={busy}>
                  {busy ? t('Saving...') : t('Save profile')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {addOpen && (
        <div className="hf-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hf-modal">
            <h3 className="hf-modal-title">{t('Add technician')}</h3>
            <form onSubmit={handleAddTech} className="stack-md">
              <div className="hf-field">
                <label className="hf-label" htmlFor="nt-name">
                  {t('Full name')}
                </label>
                <input
                  id="nt-name"
                  className="hf-input"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>
              <div className="grid-2">
                <div className="hf-field">
                  <label className="hf-label" htmlFor="nt-reg">
                    {t('Staff ID')}
                  </label>
                  <input
                    id="nt-reg"
                    className="hf-input"
                    placeholder="TECH-104"
                    value={newRegId}
                    onChange={(e) => setNewRegId(e.target.value)}
                    required
                  />
                </div>
                <div className="hf-field">
                  <label className="hf-label" htmlFor="nt-spec">
                    {t('Specialty')}
                  </label>
                  <select
                    id="nt-spec"
                    className="hf-select"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                  >
                    <option value="Plumbing">{tv('Plumbing')}</option>
                    <option value="Electrical">{tv('Electrical')}</option>
                    <option value="Carpentry">{tv('Carpentry')}</option>
                    <option value="Cleaning">{tv('Cleaning')}</option>
                    <option value="AC / Fan">{tv('AC / Fan')}</option>
                    <option value="IT Support">{tv('IT Support')}</option>
                  </select>
                </div>
              </div>
              <div className="hf-field">
                <label className="hf-label" htmlFor="nt-email">
                  {t('Email')}
                </label>
                <input
                  id="nt-email"
                  type="email"
                  className="hf-input"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                />
              </div>
              <div className="hf-field">
                <label className="hf-label" htmlFor="nt-pass">
                  {t('Temporary password (min 8 chars)')}
                </label>
                <input
                  id="nt-pass"
                  type="password"
                  minLength={8}
                  className="hf-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => setAddOpen(false)}
                >
                  {t('Cancel')}
                </button>
                <button type="submit" className="hf-btn hf-btn-primary hf-btn-sm" disabled={busy}>
                  {busy ? t('Adding...') : t('Add technician')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
