import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import { SetupNotice } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { ForceEnglish, useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { formatFriendlyError } from '../services/api';

function LoginPageContent() {
  const navigate = useNavigate();
  const { signIn, signUp, resetPassword } = useAuth();
  const { t } = useLanguage();
  const { addToast } = useToast();

  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'
  const [identifier, setIdentifier] = useState(() => localStorage.getItem('hostelfix_remember_id') || '');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [registrationId, setRegistrationId] = useState('');
  const [phone, setPhone] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    if (mode === 'signup') {
      if (!fullName.trim()) errors.fullName = t('Please enter your full name.');
      if (!registrationId.trim()) errors.registrationId = t('Please enter your university roll number (e.g. 24F-0717).');
    }
    if (!identifier.trim()) {
      errors.identifier =
        mode === 'login'
          ? t('Enter your university email or roll number.')
          : t('Enter your university email address.');
    }
    if (mode !== 'forgot') {
      if (!password) {
        errors.password = t('Please enter your password.');
      } else if (mode === 'signup' && password.length < 8) {
        errors.password = t('Password must be at least 8 characters.');
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (mode === 'login') {
        if (rememberMe) {
          localStorage.setItem('hostelfix_remember_id', identifier.trim());
        } else {
          localStorage.removeItem('hostelfix_remember_id');
        }
        const { profile: loggedProfile } = await signIn(identifier, password, { rememberMe });
        addToast(t('Welcome back, {name}.', { name: loggedProfile.full_name }));
        navigate(`/${loggedProfile.role}`, { replace: true });
      } else if (mode === 'signup') {
        const res = await signUp({
          fullName,
          email: identifier,
          registrationId,
          phone,
          password
        });
        if (res.session) {
          sessionStorage.setItem('hostelfix_session_active', '1');
          addToast(t('Account created and signed in!'));
          navigate('/student', { replace: true });
        } else {
          addToast(t('Account created. Check your inbox to confirm your email, then log in.'));
          setMode('login');
        }
      } else if (mode === 'forgot') {
        await resetPassword(identifier);
        addToast(t('Password reset link sent to your email.'));
        setMode('login');
      }
    } catch (err) {
      setServerError(formatFriendlyError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hf-login-page">
      <div
        style={{
          position: 'absolute',
          top: '1.5rem',
          insetInlineStart: '1.5rem'
        }}
      >
        <button
          type="button"
          className="hf-btn hf-btn-outline-light hf-btn-sm"
          onClick={() => navigate('/')}
        >
          <ArrowLeft size={15} className="hf-rtl-flip" />
          <span>{t('Home')}</span>
        </button>
      </div>

      <div className="hf-login-toggle-corner" style={{ right: 'auto', insetInlineEnd: '1.5rem' }}>
        <ThemeToggle />
      </div>

      <div style={{ marginBottom: '1rem', textAlign: 'center' }}>
        <img
          src="/images/hostelfix-logo.png"
          alt="HostelFix"
          className="hf-logo-lg"
        />
      </div>

      <h1 style={{ margin: '0.25rem 0 0.35rem', fontSize: '1.875rem', fontWeight: 700, textAlign: 'center' }}>
        {mode === 'login' ? t('Login') : mode === 'signup' ? t('Create Student Account') : t('Reset Password')}
      </h1>
      <p style={{ margin: '0 0 1.5rem', color: '#B8C3B9', fontSize: '0.9375rem', textAlign: 'center' }}>
        {t('Report, track and resolve hostel maintenance issues.')}
      </p>

      <div style={{ width: '100%', maxWidth: '28rem' }}>
        <SetupNotice />
      </div>

      <div className="hf-login-card">
        {serverError && (
          <div className="hf-alert hf-alert-error" role="alert">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={17} />
              <span>{serverError}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack-md" noValidate>
          {mode === 'signup' && (
            <>
              <div className="hf-field">
                <label htmlFor="hf-fullname" className="hf-label">
                  {t('Full name')}
                </label>
                <input
                  id="hf-fullname"
                  type="text"
                  className={`hf-input ${fieldErrors.fullName ? 'has-error' : ''}`}
                  placeholder="Mughees Alvi"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                {fieldErrors.fullName && (
                  <span className="hf-field-error">
                    <AlertCircle size={13} /> {fieldErrors.fullName}
                  </span>
                )}
              </div>

              <div className="grid-2">
                <div className="hf-field">
                  <label htmlFor="hf-regid" className="hf-label">
                    {t('Roll number / ID')}
                  </label>
                  <input
                    id="hf-regid"
                    type="text"
                    className={`hf-input ${fieldErrors.registrationId ? 'has-error' : ''}`}
                    placeholder="24F-0717"
                    value={registrationId}
                    onChange={(e) => setRegistrationId(e.target.value)}
                  />
                  {fieldErrors.registrationId && (
                    <span className="hf-field-error">
                      <AlertCircle size={13} /> {fieldErrors.registrationId}
                    </span>
                  )}
                </div>

                <div className="hf-field">
                  <label htmlFor="hf-phone" className="hf-label">
                    {t('Mobile number')}
                  </label>
                  <input
                    id="hf-phone"
                    type="tel"
                    dir="ltr"
                    className="hf-input"
                    placeholder="+92 300 1234567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          <div className="hf-field">
            <label htmlFor="hf-email" className="hf-label">
              {mode === 'login' ? t('Email or Roll Number') : t('Email')}
            </label>
            <input
              id="hf-email"
              type={mode === 'login' ? 'text' : 'email'}
              autoComplete="username"
              className={`hf-input ${fieldErrors.identifier ? 'has-error' : ''}`}
              placeholder={mode === 'login' ? t('Please enter your email') : 'student@hostelfix.edu'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
            {fieldErrors.identifier && (
              <span className="hf-field-error">
                <AlertCircle size={13} /> {fieldErrors.identifier}
              </span>
            )}
          </div>

          {mode !== 'forgot' && (
            <div className="hf-field">
              <label htmlFor="hf-password" className="hf-label">
                {t('Password')}
              </label>
              <div className="hf-input-wrap">
                <input
                  id="hf-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className={`hf-input ${fieldErrors.password ? 'has-error' : ''}`}
                  style={{ paddingInlineEnd: '2.5rem' }}
                  placeholder={t('Please enter your password')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="hf-input-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t('Hide password') : t('Show password')}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="hf-field-error">
                  <AlertCircle size={13} /> {fieldErrors.password}
                </span>
              )}
            </div>
          )}

          {mode === 'login' && (
            <div className="row-between" style={{ fontSize: '0.8125rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>{t('Remember me')}</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setServerError('');
                  setFieldErrors({});
                  setMode('forgot');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent-link)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '0.25rem 0'
                }}
              >
                {t('Forgot password?')}
              </button>
            </div>
          )}

          <button
            type="submit"
            className="hf-btn hf-btn-primary hf-btn-full"
            disabled={submitting}
          >
            {submitting
              ? t('Please wait...')
              : mode === 'login'
              ? t('Login')
              : mode === 'signup'
              ? t('Create account')
              : t('Send reset link')}
          </button>
        </form>

        <div
          style={{
            marginTop: '1rem',
            paddingTop: '0.9rem',
            borderTop: '1px solid var(--border-card)',
            textAlign: 'center',
            fontSize: '0.8125rem',
            color: 'var(--text-secondary)'
          }}
        >
          {mode === 'login' ? (
            <>
              {t('New hostel resident?')}{' '}
              <button
                type="button"
                onClick={() => {
                  setServerError('');
                  setFieldErrors({});
                  setMode('signup');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent-link)',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {t('Register with roll number')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setServerError('');
                setFieldErrors({});
                setMode('login');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-link)',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {t('Back to Login')}
            </button>
          )}
        </div>
      </div>

      <p style={{ marginTop: '1.25rem', fontSize: '0.75rem', color: '#9EA3AE', textAlign: 'center' }}>
        {t('Need help? Contact the hostel office.')}
      </p>
    </div>
  );
}

export function LoginPage() {
  return (
    <ForceEnglish>
      <LoginPageContent />
    </ForceEnglish>
  );
}
