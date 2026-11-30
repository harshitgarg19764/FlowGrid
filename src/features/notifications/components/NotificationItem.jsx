import Icon from '../../../components/ui/Icon';
import Button from '../../../components/ui/Button';

/**
 * NotificationItem
 * A single notification row in the feed. Clicking the item marks it read.
 */
const NotificationItem = ({ notification, onMarkRead, onDelete }) => {
  const timeAgo = (dateString) => {
    if (!dateString) return '';
    const diff = Date.now() - new Date(dateString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const iconMap = {
    booking_approved: 'circleCheck',
    booking_declined: 'x',
    booking_cancelled: 'x',
    payment_received: 'activity',
    payment_failed: 'alert',
    waitlist_offer: 'sparkle',
    waitlist_expired: 'clock',
    system: 'info',
  };

  const iconName = iconMap[notification.type] || 'bell';

  const handleClick = () => {
    if (!notification.read && onMarkRead) {
      onMarkRead(notification.id);
    }
  };

  return (
    <article
      className={`booking-row notification-item ${!notification.read ? 'notification-item--unread' : ''}`}
      onClick={handleClick}
      role={!notification.read ? 'button' : undefined}
      tabIndex={!notification.read ? 0 : undefined}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !notification.read) handleClick();
      }}
      style={{ cursor: !notification.read ? 'pointer' : 'default' }}
    >
      <div className="booking-row-head">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
          <span
            style={{
              color: notification.read ? 'var(--color-text-muted)' : 'var(--color-primary)',
              flexShrink: 0,
              marginTop: 2,
            }}
          >
            <Icon name={iconName} size={18} />
          </span>
          <div>
            <h3 style={{ fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>
              {notification.title || 'Notification'}
            </h3>
            {notification.message && (
              <p
                className="page-lede"
                style={{ fontSize: 'var(--text-xs)', marginTop: 0 }}
              >
                {notification.message}
              </p>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexShrink: 0 }}>
          {!notification.read && (
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'var(--color-primary)',
                display: 'inline-block',
              }}
              aria-label="Unread"
            />
          )}
          <span className="meta-label mono" style={{ fontSize: 'var(--text-xs)' }}>
            {timeAgo(notification.createdAt)}
          </span>
        </div>
      </div>

      <div className="booking-row-foot" style={{ marginTop: 'var(--space-2)' }}>
        <span />
        <div className="booking-row-actions" onClick={(e) => e.stopPropagation()}>
          {!notification.read && (
            <Button variant="ghost" size="sm" onClick={() => onMarkRead?.(notification.id)}>
              Mark read
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => onDelete?.(notification.id)}>
            <Icon name="x" size={13} />
          </Button>
        </div>
      </div>
    </article>
  );
};

export default NotificationItem;
