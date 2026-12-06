import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Filter } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { getWorkspaceKey } from '../i18n/translations';
import {
  fetchNotifications,
  formatFriendlyError,
  formatRelativeTime,
  markAllNotificationsRead,
  markNotificationRead
} from '../services/api';

export function NotificationsPage() {
  const { profile, refreshUnreadCount } = useAuth();
  const { addToast } = useToast();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchNotifications(profile.id);
      setItems(data);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkAllRead = async () => {
    if (!profile?.id) return;
    try {
      await markAllNotificationsRead(profile.id);
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      await refreshUnreadCount();
      addToast(t('All notifications marked as read.'));
    } catch (err) {
      addToast(formatFriendlyError(err), 'error');
    }
  };

  const handleOpenComplaint = async (notif) => {
    if (!notif.is_read) {
      await markNotificationRead(notif.id);
      await refreshUnreadCount();
    }
    const complaintId = notif.complaint?.id || notif.complaint_id;
    if (!complaintId) return;
    if (profile?.role === 'technician') {
      navigate(`/technician/jobs/${complaintId}`);
    } else if (profile?.role === 'warden' || profile?.role === 'admin') {
      navigate(`/warden/complaints/${complaintId}`);
    } else {
      navigate(`/student/complaints/${complaintId}`);
    }
  };

  const visible = filter === 'unread' ? items.filter((n) => !n.is_read) : items;

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <p className="eyebrow">{t(getWorkspaceKey(profile?.role))}</p>
          <h1 className="page-title">{t('notifications')}</h1>
        </div>

        <div className="hf-filter-row">
          <button
            type="button"
            className={`hf-chip ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            <Filter size={13} />
            <span>{t('All')}</span>
            {filter === 'all' && <Check size={13} />}
          </button>
          <button
            type="button"
            className={`hf-chip ${filter === 'unread' ? 'active' : ''}`}
            onClick={() => setFilter('unread')}
          >
            <Filter size={13} />
            <span>{t('Unread')}</span>
            {filter === 'unread' && <Check size={13} />}
          </button>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : visible.length === 0 ? (
          <EmptyState
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description="Status changes and assignment alerts for your complaints will appear here."
          />
        ) : (
          <div className="stack-lg">
            <div className="hf-table-card">
              <div className="hf-table-card-head">
                <div className="hf-table-card-head-left">
                  <div className="hf-header-counts" aria-label={t('Recent updates')}>
                    <span className="hf-orange-pill">{t('Total: {count}', { count: items.length })}</span>
                    <span className="hf-orange-pill">
                      {t('Unread: {count}', {
                        count: items.filter((n) => !n.is_read).length
                      })}
                    </span>
                  </div>
                  <h2>{t('Recent updates')}</h2>
                </div>
              </div>
              <div className="hf-table-scroll">
                <table className="hf-table">
                  <thead>
                    <tr>
                      <th>{t('TYPE')}</th>
                      <th>{t('NOTIFICATION')}</th>
                      <th>{t('WHEN')}</th>
                      <th>{t('ACTION')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((n) => (
                      <tr key={n.id} style={{ fontWeight: n.is_read ? 400 : 600 }}>
                        <td>
                          <StatusBadge value={n.type_label === 'Fixed' ? 'Fix' : n.type_label} />
                        </td>
                        <td>{n.message}</td>
                        <td>{formatRelativeTime(n.created_at, lang)}</td>
                        <td>
                          {n.complaint_id && (
                            <button
                              type="button"
                              className="hf-btn hf-btn-secondary hf-btn-sm"
                              onClick={() => handleOpenComplaint(n)}
                            >
                              {t('View details')}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <button
                type="button"
                className="hf-btn hf-btn-primary"
                onClick={handleMarkAllRead}
                disabled={items.every((n) => n.is_read)}
              >
                {t('Mark all read')}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
