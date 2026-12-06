import { useLanguage } from '../context/LanguageContext';

export function StatusBadge({ value }) {
  const { tv } = useLanguage();
  const normalized = (value || '').toLowerCase().trim();

  let cls = 'hf-badge hf-badge-neutral';
  if (
    normalized === 'reported' ||
    normalized === 'busy' ||
    normalized === 'maintenance' ||
    normalized === 'escalated'
  ) {
    cls = 'hf-badge hf-badge-reported';
  } else if (normalized === 'assigned' || normalized === 'pending') {
    cls = 'hf-badge hf-badge-assigned';
  } else if (
    normalized === 'fixed' ||
    normalized === 'fix' ||
    normalized === 'resolved' ||
    normalized === 'completed' ||
    normalized === 'available' ||
    normalized === 'active'
  ) {
    cls = 'hf-badge hf-badge-fixed';
  } else if (
    normalized === 'technician on the way' ||
    normalized === 'under repair' ||
    normalized === 'in progress' ||
    normalized === 'technician'
  ) {
    cls = 'hf-badge hf-badge-progress';
  } else if (
    normalized === 'off duty' ||
    normalized === 'closed' ||
    normalized === 'rejected' ||
    normalized === 'cancelled'
  ) {
    cls = 'hf-badge hf-badge-closed';
  } else if (normalized === 'admin') {
    cls = 'hf-badge hf-badge-admin';
  } else if (normalized === 'warden') {
    cls = 'hf-badge hf-badge-warden';
  }

  return <span className={cls}>{tv(value)}</span>;
}
