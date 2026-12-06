import { AlertTriangle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  busy = false,
  onConfirm,
  onCancel
}) {
  const { t } = useLanguage();
  if (!open) return null;

  return (
    <div className="hf-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="hf-modal">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
          <AlertTriangle size={20} style={{ color: danger ? 'var(--danger)' : 'var(--accent-primary)' }} />
          <h3 id="confirm-title" className="hf-modal-title" style={{ margin: 0 }}>
            {t(title)}
          </h3>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0 0 1.25rem', lineHeight: 1.5 }}>
          {t(message)}
        </p>
        <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="hf-btn hf-btn-secondary hf-btn-sm" onClick={onCancel} disabled={busy}>
            {t(cancelLabel)}
          </button>
          <button
            type="button"
            className={`hf-btn hf-btn-sm ${danger ? 'hf-btn-danger' : 'hf-btn-primary'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? t('Please wait...') : t(confirmLabel)}
          </button>
        </div>
      </div>
    </div>
  );
}
