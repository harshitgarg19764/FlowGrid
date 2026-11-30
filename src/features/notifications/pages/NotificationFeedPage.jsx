import { useState, useEffect, useCallback } from 'react';
import notificationService from '../notificationService';
import NotificationItem from '../components/NotificationItem';
import Loader from '../../../components/ui/Loader';
import EmptyState from '../../../components/ui/EmptyState';
import Button from '../../../components/ui/Button';
import Icon from '../../../components/ui/Icon';

/**
 * NotificationFeedPage
 * Chronological inbox: unread first, with mark-read and delete actions.
 */
const NotificationFeedPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await notificationService.getNotifications();
      setNotifications(Array.isArray(data) ? data : data?.notifications || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch {
      // silent — we still show the item
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch {
      // silent
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not mark all as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const unread = notifications.filter((n) => !n.read);
  const read = notifications.filter((n) => n.read);

  return (
    <div className="page page--mid">
      <header className="page-head">
        <div>
          <h1>Notifications</h1>
          <p className="page-lede">
            Updates on your bookings, waitlist offers, and payment activity.
          </p>
        </div>

        {unread.length > 0 && (
          <div className="page-head-aside">
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllRead}
              loading={markingAll}
              disabled={markingAll}
            >
              <Icon name="check" size={14} />
              Mark all read
            </Button>
          </div>
        )}
      </header>

      {error && (
        <div className="notice notice--danger" role="alert">
          <Icon name="alert" size={18} />
          <div>
            <strong className="notice-title">Error</strong>
            {error}
          </div>
        </div>
      )}

      {loading ? (
        <div className="loading-block">
          <Loader size="large" text="Loading notifications" />
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon="bell"
          title="All caught up"
          description="When there are updates on your bookings, waitlists, or payments they will appear here."
        />
      ) : (
        <>
          {unread.length > 0 && (
            <section aria-labelledby="unread-heading">
              <h2 id="unread-heading" className="section-label mono">
                Unread
                <span className="tab-count" style={{ marginLeft: 'var(--space-2)' }}>
                  {unread.length}
                </span>
              </h2>
              <div className="notification-list">
                {unread.map((n) => (
                  <NotificationItem
                    key={n.id}
                    notification={n}
                    onMarkRead={handleMarkRead}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </section>
          )}

          {read.length > 0 && (
            <section
              aria-labelledby="read-heading"
              style={{ marginTop: unread.length > 0 ? 'var(--space-8)' : 0 }}
            >
              <h2 id="read-heading" className="section-label mono">
                Earlier
              </h2>
              <div className="notification-list">
                {read.map((n) => (
                  <NotificationItem
                    key={n.id}
                    notification={n}
                    onMarkRead={handleMarkRead}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default NotificationFeedPage;
