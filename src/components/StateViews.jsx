import { AlertCircle, Inbox } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { useLanguage } from '../context/LanguageContext';

export function LoadingState({ rows = 3 }) {
  const { t } = useLanguage();
  return (
    <div className="hf-card stack-md" aria-busy="true" aria-label={t('Loading content')}>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="hf-skeleton" style={{ width: idx % 2 === 0 ? '100%' : '78%', height: '2.25rem' }} />
      ))}
    </div>
  );
}

export function EmptyState({ title, description, actionLabel, onAction }) {
  const { t } = useLanguage();
  return (
    <div className="hf-empty-state">
      <Inbox size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem' }} />
      <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem' }}>{t(title)}</h3>
      <p style={{ margin: '0 auto 1rem', maxWidth: '28rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
        {t(description)}
      </p>
      {actionLabel && onAction && (
        <button type="button" className="hf-btn hf-btn-primary hf-btn-sm" onClick={onAction}>
          {t(actionLabel)}
        </button>
      )}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  const { t } = useLanguage();
  if (!message) return null;
  return (
    <div className="hf-alert hf-alert-error" role="alert">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <AlertCircle size={18} />
        <span>{t(message)}</span>
      </div>
      {onRetry && (
        <button type="button" className="hf-btn hf-btn-secondary hf-btn-sm" onClick={onRetry}>
          {t('Retry')}
        </button>
      )}
    </div>
  );
}

export function SetupNotice() {
  const { lang, t } = useLanguage();
  if (isSupabaseConfigured) return null;
  return (
    <div className="hf-alert hf-alert-warning" role="status">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
        <AlertCircle size={18} />
        {lang === 'ur' ? (
          <span>
            {t(
              'Supabase credentials are not configured yet. Copy .env.example to .env, add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY, and run supabase/schema.sql, rls.sql, and seed.sql.'
            )}
          </span>
        ) : (
          <span>
            Supabase credentials are not configured yet. Copy <code>.env.example</code> to{' '}
            <code>.env</code>, add <code>VITE_SUPABASE_URL</code> &amp; <code>VITE_SUPABASE_ANON_KEY</code>, and run{' '}
            <code>supabase/schema.sql</code>, <code>rls.sql</code>, and <code>seed.sql</code>.
          </span>
        )}
      </div>
    </div>
  );
}
