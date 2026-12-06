import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createComplaint, advanceComplaintStage } from '../services/api';
import { useToast } from './ToastContext';
import { useLanguage } from './LanguageContext';
import { isSupabaseConfigured } from '../lib/supabase';

const QUEUE_KEY = 'hostelfix_offline_queue_v1';
const OfflineContext = createContext(null);

export function OfflineProvider({ children }) {
  const { addToast } = useToast();
  const { t } = useLanguage();
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queue, setQueue] = useState(() => {
    try {
      const raw = localStorage.getItem(QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [syncing, setSyncing] = useState(false);

  const persistQueue = useCallback((nextQueue) => {
    setQueue(nextQueue);
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(nextQueue));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const enqueueAction = useCallback(
    (item) => {
      const entry = {
        ...item,
        id: `offline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        queuedAt: new Date().toISOString()
      };
      const next = [...queue, entry];
      persistQueue(next);
      return entry;
    },
    [queue, persistQueue]
  );

  const flushQueue = useCallback(async () => {
    if (!isSupabaseConfigured || !navigator.onLine || queue.length === 0 || syncing) return;
    setSyncing(true);
    const remaining = [];
    let syncedCount = 0;

    for (const item of queue) {
      try {
        if (item.type === 'CREATE_COMPLAINT') {
          await createComplaint({
            ...item.payload,
            photoFiles: [],
            clientOfflineId: item.id
          });
          syncedCount += 1;
        } else if (item.type === 'ADVANCE_STAGE') {
          await advanceComplaintStage({
            ...item.payload,
            completionPhotoFiles: []
          });
          syncedCount += 1;
        }
      } catch {
        remaining.push(item);
      }
    }

    persistQueue(remaining);
    setSyncing(false);

    if (syncedCount > 0) {
      addToast(t('Back online - {count} queued action(s) synced automatically.', { count: syncedCount }));
    }
  }, [queue, syncing, persistQueue, addToast, t]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      flushQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [flushQueue]);

  useEffect(() => {
    if (isOnline && queue.length > 0) {
      flushQueue();
    }
  }, [isOnline, queue.length, flushQueue]);

  return (
    <OfflineContext.Provider
      value={{
        isOnline,
        queue,
        syncing,
        enqueueAction,
        flushQueue
      }}
    >
      {children}
    </OfflineContext.Provider>
  );
}

export function useOffline() {
  const ctx = useContext(OfflineContext);
  if (!ctx) throw new Error('useOffline must be used inside OfflineProvider');
  return ctx;
}
