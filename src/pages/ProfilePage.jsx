import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { ConfirmModal } from '../components/ConfirmModal';
import { ErrorBanner } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { getWorkspaceKey } from '../i18n/translations';
import {
  changeOwnPassword,
  fetchHostelStructure,
  formatFriendlyError,
  updateProfile
} from '../services/api';

export function ProfilePage() {
  const { profile, refreshProfile, signOut } = useAuth();
  const { lang, setLang, t, tv } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('profile'); // 'profile' | 'preferences' | 'security'
  const [editing, setEditing] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [notifPref, setNotifPref] = useState('In-app and email');
  const [languagePref, setLanguagePref] = useState(lang);
  const [roomId, setRoomId] = useState('');
  const [rooms, setRooms] = useState([]);
  const [buildings, setBuildings] = useState([]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setPhone(profile.phone || '');
    setNotifPref(profile.notification_pref || 'In-app and email');
    setLanguagePref(profile.language_pref || lang);
    setRoomId(profile.room_id || '');
  }, [profile, lang]);

  useEffect(() => {
    fetchHostelStructure()
      .then(({ buildings: b, rooms: r }) => {
        setBuildings(b);
        setRooms(r);
      })
      .catch(() => {});
  }, []);

  const switchTab = (nextTab) => {
    setError('');
    if (nextTab !== 'profile' && editing) {
      setEditing(false);
    }
    setTab(nextTab);
  };

  const handleSaveProfile = async () => {
    if (!profile?.id || !fullName.trim()) {
      setError(t('Full name cannot be empty.'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      await updateProfile(profile.id, {
        full_name: fullName.trim(),
        phone: phone.trim()
      });
      await refreshProfile();
      setEditing(false);
      addToast(t('Profile updated.'));
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    if (!profile?.id) return;
    setSaving(true);
    setError('');
    try {
      const selectedRoom = rooms.find((r) => r.id === roomId);
      await updateProfile(profile.id, {
        notification_pref: notifPref,
        language_pref: languagePref,
        room_id: roomId || null,
        building_id: selectedRoom?.building_id || profile.building_id || null,
        floor_id: selectedRoom?.floor_id || profile.floor_id || null
      });
      await refreshProfile();
      setLang(languagePref);
      setLanguagePref(languagePref);
      addToast(
        languagePref === 'ur' ? 'ترجیحات محفوظ ہو گئیں۔' : 'Preferences saved.'
      );
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!currentPassword) {
      setError(t('Please enter your current password.'));
      return;
    }
    if (newPassword.length < 8) {
      setError(t('New password must be at least 8 characters.'));
      return;
    }
    if (newPassword === currentPassword) {
      setError(t('New password must be different from your current password.'));
      return;
    }
    setSaving(true);
    try {
      await changeOwnPassword(newPassword, currentPassword, profile?.email || '');
      setCurrentPassword('');
      setNewPassword('');
      addToast(t('Password updated successfully.'));
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const roleLabel = tv(profile?.role || 'student');
  const locSummary = profile?.building?.name
    ? `${profile.building.name}${profile.room?.name ? `, ${profile.room.name}` : ''}`
    : t('Campus Residence');

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <p className="eyebrow">{t(getWorkspaceKey(profile?.role))}</p>
          <h1 className="page-title">{t('profileSettings')}</h1>
        </div>

        <div className="hf-tabs" role="tablist" aria-label={t('profileSettings')}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'profile'}
            className={`hf-tab ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => switchTab('profile')}
          >
            {t('My Profile')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'preferences'}
            className={`hf-tab ${tab === 'preferences' ? 'active' : ''}`}
            onClick={() => switchTab('preferences')}
          >
            {t('Preferences')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'security'}
            className={`hf-tab ${tab === 'security' ? 'active' : ''}`}
            onClick={() => switchTab('security')}
          >
            {t('Security')}
          </button>
        </div>

        <ErrorBanner message={error} />

        <div className="stack-lg">
          {/* Tab 1: My Profile — Account Information */}
          {tab === 'profile' && (
            <section className="hf-card-dark stack-md">
              <h2
                className="hf-card-title"
                style={{ marginBottom: '0.25rem' }}
              >
                {t('Account information')}
              </h2>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.35rem' }}>
                <div
                  style={{
                    width: '3.75rem',
                    height: '3.75rem',
                    borderRadius: '50%',
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--text-on-accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '1.125rem',
                    flexShrink: 0
                  }}
                >
                  {profile?.avatar_initials || 'HF'}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{profile?.full_name}</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-on-dark-muted)' }}>
                    {roleLabel} . {locSummary}
                  </div>
                </div>
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="prof-name">
                  {t('Full name')}
                </label>
                <input
                  id="prof-name"
                  className="hf-input"
                  value={fullName}
                  disabled={!editing}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="prof-reg">
                  {t('Registration ID')}
                </label>
                <input
                  id="prof-reg"
                  className="hf-input"
                  value={profile?.registration_id || '-'}
                  disabled
                />
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="prof-email">
                  {t('Email')}
                </label>
                <input
                  id="prof-email"
                  className="hf-input"
                  value={profile?.email || ''}
                  disabled
                />
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="prof-phone">
                  {t('Phone')}
                </label>
                <input
                  id="prof-phone"
                  dir="ltr"
                  className="hf-input"
                  value={phone}
                  disabled={!editing}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="row-wrap" style={{ marginTop: '0.25rem' }}>
                {editing ? (
                  <>
                    <button
                      type="button"
                      className="hf-btn hf-btn-primary hf-btn-sm"
                      onClick={handleSaveProfile}
                      disabled={saving}
                    >
                      {saving ? t('Saving...') : t('Save profile')}
                    </button>
                    <button
                      type="button"
                      className="hf-btn hf-btn-secondary hf-btn-sm"
                      onClick={() => {
                        setFullName(profile?.full_name || '');
                        setPhone(profile?.phone || '');
                        setEditing(false);
                      }}
                    >
                      {t('cancel')}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="hf-btn hf-btn-profile-edit hf-btn-sm"
                    onClick={() => setEditing(true)}
                  >
                    {t('Edit profile')}
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Tab 2: Preferences */}
          {tab === 'preferences' && (
            <section className="hf-card stack-md">
              <h2 className="hf-card-title" style={{ marginBottom: 0 }}>
                {t('Preferences')}
              </h2>

              <div className="hf-field">
                <label className="hf-label" htmlFor="pref-notif">
                  {t('notifications')}
                </label>
                <select
                  id="pref-notif"
                  className="hf-select"
                  value={notifPref}
                  onChange={(e) => setNotifPref(e.target.value)}
                >
                  <option value="In-app and email">{tv('In-app and email')}</option>
                  <option value="In-app only">{tv('In-app only')}</option>
                  <option value="Muted">{tv('Muted')}</option>
                </select>
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="pref-lang">
                  {t('Language')}
                </label>
                <select
                  id="pref-lang"
                  className="hf-select"
                  value={languagePref}
                  onChange={(e) => setLanguagePref(e.target.value)}
                >
                  <option value="en">English</option>
                  <option value="ur">Urdu (اردو)</option>
                </select>
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="pref-loc">
                  {t('Default location')}
                </label>
                <select
                  id="pref-loc"
                  className="hf-select"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                >
                  <option value="">{t('Select default room')}</option>
                  {rooms.map((r) => {
                    const b = buildings.find((item) => item.id === r.building_id);
                    return (
                      <option key={r.id} value={r.id}>
                        {b ? `${b.name} . ` : ''}
                        {r.name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <button
                  type="button"
                  className="hf-btn hf-btn-primary hf-btn-sm"
                  onClick={handleSavePreferences}
                  disabled={saving}
                >
                  {saving ? t('Saving...') : t('saveChanges')}
                </button>
              </div>
            </section>
          )}

          {/* Tab 3: Security — Password & Account Security */}
          {tab === 'security' && (
            <section className="hf-card stack-md">
              <h2 className="hf-card-title" style={{ marginBottom: 0 }}>
                {t('Password & Account Security')}
              </h2>
              <form onSubmit={handlePasswordSave} className="stack-md">
                <div className="grid-2">
                  <div className="hf-field">
                    <label className="hf-label" htmlFor="sec-curr">
                      {t('Current password')}
                    </label>
                    <input
                      id="sec-curr"
                      type="password"
                      autoComplete="current-password"
                      className="hf-input"
                      placeholder={t('Enter your old password')}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                  </div>
                  <div className="hf-field">
                    <label className="hf-label" htmlFor="sec-new">
                      {t('New password')}
                    </label>
                    <input
                      id="sec-new"
                      type="password"
                      autoComplete="new-password"
                      className="hf-input"
                      placeholder={t('Enter a new password')}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    className="hf-btn hf-btn-primary hf-btn-sm"
                    disabled={saving}
                  >
                    {saving ? t('Saving...') : t('saveChanges')}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Standalone Danger Sign Out Action (Figma Frame 2) */}
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <button
              type="button"
              className="hf-btn hf-btn-danger"
              onClick={() => setConfirmSignOut(true)}
            >
              {t('signOut')}
            </button>
          </div>
        </div>
      </main>

      <ConfirmModal
        open={confirmSignOut}
        title="Sign out of HostelFix?"
        message="You will be returned to the login screen. Any offline-queued items remain saved on this device."
        confirmLabel="Sign out"
        danger
        onConfirm={handleSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </div>
  );
}
