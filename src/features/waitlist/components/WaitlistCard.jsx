import Icon from '../../../components/ui/Icon';
import Button from '../../../components/ui/Button';
import StatusBadge from '../../../components/ui/StatusBadge';

/**
 * WaitlistCard
 * A single waitlist entry showing resource, position, deadline and actions.
 */
const WaitlistCard = ({ entry, onAcceptOffer, onLeave }) => {
  const hasOffer = entry.status === 'OFFER_MADE' && entry.offer;
  const isActive = entry.status === 'WAITING';
  const isFulfilled = entry.status === 'FULFILLED';
  const isExpired = entry.status === 'EXPIRED';

  const joinedOn = entry.createdAt
    ? new Date(entry.createdAt).toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Recently';

  const offerExpiry = entry.offer?.expiresAt
    ? new Date(entry.offer.expiresAt).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : null;

  return (
    <article className="booking-row" data-status={entry.status}>
      <div className="booking-row-head">
        <div>
          <h3>{entry.resourceName || `Resource ${entry.resourceId}`}</h3>
          <span className="booking-org">
            <Icon name="building" size={13} />
            {entry.organisationName || 'Affiliated organisation'}
          </span>
        </div>

        <StatusBadge status={entry.status || 'WAITING'} />
      </div>

      <dl className="booking-row-meta">
        {isActive && (
          <div>
            <dt className="meta-label">Queue position</dt>
            <dd className="meta-value meta-value--strong">
              #{entry.position ?? '—'}
            </dd>
          </div>
        )}
        <div>
          <dt className="meta-label">Joined</dt>
          <dd className="meta-value">{joinedOn}</dd>
        </div>
        {entry.requestedStartTime && (
          <div>
            <dt className="meta-label">Requested date</dt>
            <dd className="meta-value">
              {new Date(entry.requestedStartTime).toLocaleDateString(undefined, {
                dateStyle: 'medium',
              })}
            </dd>
          </div>
        )}
      </dl>

      {hasOffer && (
        <div className="notice notice--success" role="status" style={{ margin: 'var(--space-3) 0 0' }}>
          <Icon name="sparkle" size={18} />
          <div>
            <strong className="notice-title">Slot available!</strong>A slot opened up for you.
            {offerExpiry && ` Accept by ${offerExpiry} or it will be released to the next person.`}
          </div>
        </div>
      )}

      <div className="booking-row-foot">
        <span className="booking-ref mono">
          {isFulfilled && 'Slot accepted'}
          {isExpired && 'Position expired'}
          {isActive && 'In queue'}
          {hasOffer && 'Offer pending acceptance'}
        </span>

        <div className="booking-row-actions">
          {hasOffer && onAcceptOffer && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onAcceptOffer(entry.id, entry.offer.id)}
            >
              <Icon name="circleCheck" size={14} />
              Accept slot
            </Button>
          )}
          {(isActive || hasOffer) && onLeave && (
            <Button variant="ghost-danger" size="sm" onClick={() => onLeave(entry)}>
              Leave queue
            </Button>
          )}
        </div>
      </div>
    </article>
  );
};

export default WaitlistCard;
