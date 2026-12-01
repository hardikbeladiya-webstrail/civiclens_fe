import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from './Icon';
import api from '../api';
import { NotificationListSkeleton } from './Skeleton';
import { useAuth } from '../context/AuthContext';
import { useFeatures } from '../context/FeaturesContext';
import { relativeTime } from '../utils';

export default function NotificationBell() {
  const { user } = useAuth();
  const { isEnabled, loading: featuresLoading } = useFeatures();
  const notificationsEnabled = isEnabled('notifications');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef(null);

  const load = useCallback(async () => {
    if (!user || !notificationsEnabled) return;
    setLoading(true);
    try {
      const { data } = await api.get('/notifications', { params: { limit: 20 } });
      setItems(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      setItems([]);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, [user, notificationsEnabled]);

  useEffect(() => {
    if (featuresLoading) return undefined;
    load();
    if (!user || !notificationsEnabled) return undefined;
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load, user, notificationsEnabled, featuresLoading]);

  useEffect(() => {
    function onDocClick(e) {
      if (!panelRef.current?.contains(e.target)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  if (!user || !notificationsEnabled) return null;

  async function markRead(id) {
    await api.patch(`/notifications/${id}/read`);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  async function markAll() {
    await api.post('/notifications/read-all');
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) load();
        }}
        className="relative rounded-[6px] bg-mist p-2 text-muted transition hover:bg-[#d8dadf] hover:text-ink"
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-[14px] border border-line bg-surface shadow-lift sm:w-96">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <div className="text-sm font-semibold text-ink">Notifications</div>
              <div className="text-xs text-muted">{unreadCount} unread</div>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="text-xs font-semibold text-civic hover:text-civic-dark"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && items.length === 0 && (
              <NotificationListSkeleton count={4} />
            )}
            {!loading && items.length === 0 && (
              <p className="p-4 text-sm text-muted">No notifications yet.</p>
            )}
            {items.map((n) => (
              <Link
                key={n.id}
                to={n.link || '/'}
                onClick={() => {
                  if (!n.read) markRead(n.id);
                  setOpen(false);
                }}
                className={`block border-b border-mist px-4 py-3 hover:bg-canvas ${
                  n.read ? 'bg-white' : 'bg-sky'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-medium text-ink">{n.title}</div>
                  {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-civic" />}
                </div>
                {n.body && <p className="mt-0.5 line-clamp-2 text-xs text-muted">{n.body}</p>}
                <p className="mt-1 text-[11px] text-muted/80">{relativeTime(n.createdAt)}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
