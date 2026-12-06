import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, Clock, Users, Phone, Mail } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { ForceEnglish, useLanguage } from '../context/LanguageContext';

function HomePageContent() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { t } = useLanguage();
  const [supportOpen, setSupportOpen] = useState(false);

  const handleEnterWorkspace = () => {
    if (profile?.role) {
      navigate(`/${profile.role}`);
    } else {
      navigate('/login');
    }
  };

  const handleGoToLogin = () => {
    navigate('/login');
  };

  return (
    <div id="top" className="app-shell">
      <Navbar variant="public" />

      <main className="hf-home-wrap">
        {/* Hero Banner */}
        <section
          className="hf-hero"
          style={{ backgroundImage: 'url(/images/hero-hostel.jpg)' }}
        >
          <div className="hf-hero-content">
            <p className="eyebrow" style={{ color: '#D9B773' }}>
              {t('WELCOME TO A BETTER EVERYDAY')}
            </p>
            <h1 className="hf-hero-h1">
              {t('A place to belong.')}
              <br />
              {t('A simpler way to live.')}
            </h1>
            <p className="hf-hero-sub">
              {t(
                'Your campus home deserves thoughtful care. Report an issue, follow its progress, and get back to what matters.'
              )}
            </p>
            <div className="row-wrap">
              <button
                type="button"
                className="hf-btn hf-btn-primary"
                onClick={handleEnterWorkspace}
              >
                <span>{t('Enter your workspace')}</span>
                <ArrowUpRight size={16} />
              </button>
              <a href="#how-it-works" className="hf-btn hf-btn-outline-light">
                {t('Discover how it works')}
              </a>
            </div>
          </div>

          <div className="hf-hero-foot">
            <span style={{ letterSpacing: '0.08em', fontWeight: 600 }}>
              {t('THOUGHTFUL SPACES. CONNECTED LIVING.')}
            </span>
            <span>{t('Campus life, beautifully supported.')}</span>
          </div>
        </section>

        {/* Value Proposition Strip */}
        <section id="services" className="hf-strip-3" aria-label={t('Services')}>
          <div className="hf-strip-item">
            <CheckCircle2 size={17} style={{ color: 'var(--accent-eyebrow)' }} />
            <span>{t('Care for your campus home')}</span>
          </div>
          <div className="hf-strip-item">
            <Clock size={17} style={{ color: 'var(--accent-eyebrow)' }} />
            <span>{t('Clear updates, every step')}</span>
          </div>
          <div className="hf-strip-item">
            <Users size={17} style={{ color: 'var(--accent-eyebrow)' }} />
            <span>{t('One connected community')}</span>
          </div>
        </section>

        {/* How HostelFix Works */}
        <section id="how-it-works" className="stack-lg">
          <div className="row-between">
            <div>
              <p className="eyebrow">{t('HOW HOSTELFIX WORKS')}</p>
              <h2
                style={{
                  fontSize: 'clamp(1.75rem, 3vw, 2.5rem)',
                  fontWeight: 600,
                  letterSpacing: '-0.03em',
                  margin: 0
                }}
              >
                {t('Less chasing. More living.')}
              </h2>
            </div>
            <p
              style={{
                maxWidth: '25rem',
                margin: 0,
                color: 'var(--text-secondary)',
                fontSize: '0.9375rem'
              }}
            >
              {t(
                'From the first report to the final fix, everything is in one place. Simple for residents. Connected for the people who care for them.'
              )}
            </p>
          </div>

          <div className="grid-3">
            <article className="hf-step-card">
              <p className="eyebrow">{t('01 / REPORT')}</p>
              <h3>{t('A little detail. A better fix.')}</h3>
              <p>
                {t('Tell us what needs attention, choose a location, and add a photo if it helps.')}
              </p>
            </article>

            <article className="hf-step-card">
              <p className="eyebrow">{t('02 / FOLLOW')}</p>
              <h3>{t('No more wondering.')}</h3>
              <p>
                {t('See who is assigned and follow your repair as it moves toward resolution.')}
              </p>
            </article>

            <article className="hf-step-card">
              <p className="eyebrow">{t('03 / RELAX')}</p>
              <h3>{t('Back to feeling at home.')}</h3>
              <p>
                {t('Confirm the repair, share your feedback, and carry on with campus life.')}
              </p>
            </article>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section id="support" className="hf-cta-banner">
          <div>
            <p className="eyebrow" style={{ color: '#D9B773' }}>
              {t('YOUR HOME. OUR SHARED RESPONSIBILITY.')}
            </p>
            <h2 style={{ margin: '0.25rem 0 0.4rem', fontSize: '1.625rem', fontWeight: 600 }}>
              {t('Good living starts with good care.')}
            </h2>
            <p style={{ margin: 0, color: 'var(--text-on-dark-muted)', fontSize: '0.9375rem' }}>
              {t('A more comfortable campus is only a sign-in away.')}
            </p>
          </div>
          <button
            type="button"
            className="hf-btn hf-btn-primary"
            onClick={handleGoToLogin}
          >
            <span>{t('Sign in to HostelFix')}</span>
            <ArrowUpRight size={16} />
          </button>
        </section>

        {/* Footer */}
        <footer
          style={{
            borderTop: '1px solid var(--border-card)',
            paddingTop: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            fontSize: '0.8125rem',
            color: 'var(--text-secondary)'
          }}
        >
          <strong style={{ letterSpacing: '0.06em', color: 'var(--text-primary)' }}>
            {t('HOSTELFIX')}
          </strong>
          <span>{t('Thoughtful care for the place you call home.')}</span>
          <button
            type="button"
            className="back-link"
            style={{ margin: 0 }}
            onClick={() => setSupportOpen(true)}
          >
            <span>{t('Contact the hostel office')}</span>
            <ArrowUpRight size={14} />
          </button>
        </footer>
      </main>

      {supportOpen && (
        <div className="hf-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="office-title">
          <div className="hf-modal">
            <h3 id="office-title" className="hf-modal-title">
              {t('Hostel Administration & Emergency Desk')}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: 0 }}>
              {t('If you do not have smartphone access or face an urgent utility hazard, reach the hostel office directly:')}
            </p>
            <div className="stack-sm" style={{ marginBottom: '1.25rem', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Phone size={15} style={{ color: 'var(--accent-eyebrow)' }} />
                <span>{t('Warden Front Desk: +92 51 111-128-128 (Ext. 402)')}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Mail size={15} style={{ color: 'var(--accent-eyebrow)' }} />
                <span>{t('hostel.office@nu.edu.pk . Hostel A Ground Floor')}</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="hf-btn hf-btn-primary hf-btn-sm"
                onClick={() => setSupportOpen(false)}
              >
                {t('Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function HomePage() {
  return (
    <ForceEnglish>
      <HomePageContent />
    </ForceEnglish>
  );
}
