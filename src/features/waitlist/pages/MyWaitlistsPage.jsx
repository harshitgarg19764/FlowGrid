import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import waitlistService from '../waitlistService';
import WaitlistCard from '../components/WaitlistCard';
import Loader from '../../../components/ui/Loader';
import EmptyState from '../../../components/ui/EmptyState';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Icon from '../../../components/ui/Icon';
import { ROUTES } from '../../../constants/routes';

/**
 * MyWaitlistsPage
 * Customer's personal waitlist queue — position, offers, and leave actions.
 */
const MyWaitlistsPage = () => {
  const [waitlists, setWaitlists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [leaveModalEntry, setLeaveModalEntry] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState('');

  const fetchWaitlists = useCallback(async () => {
    setLoading(true);
    try {
      const data = await waitlistService.getMyWaitlists();
      setWaitlists(Array.isArray(data) ? data : data?.waitlists || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load your waitlists.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWaitlists();
  }, [fetchWaitlists]);

  const handleAcceptOffer = async (waitlistId, offerId) => {
    try {
      await waitlistService.acceptOffer(waitlistId, offerId);
      await fetchWaitlists();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not accept the slot offer.');
    }
  };

  const handleLeave = async () => {
    if (!leaveModalEntry) return;
    setLeaving(true);
    setLeaveError('');
    try {
      await waitlistService.leaveWaitlist(leaveModalEntry.id);
      setLeaveModalEntry(null);
      await fetchWaitlists();
    } catch (err) {
      setLeaveError(err.response?.data?.message || 'Failed to leave waitlist.');
    } finally {
      setLeaving(false);
    }
  };

  const active = waitlists.filter((w) => w.status !== 'EXPIRED' && w.status !== 'FULFILLED');
  const past = waitlists.filter((w) => w.status === 'EXPIRED' || w.status === 'FULFILLED');

  return (
    <div className="page page--mid">
      <header className="page-head">
        <div>
          <h1>Waitlists</h1>
          <p className="page-lede">
            Resources you are queued for. We will notify you when a slot opens up.
          </p>
        </div>

        <div className="page-head-aside">
          <span className="page-head-figure">{loading ? '—' : active.length}</span>
          <span className="page-head-caption">active queues</span>
        </div>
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
          <Loader size="large" text="Loading waitlists" />
        </div>
      ) : waitlists.length === 0 ? (
        <EmptyState
          icon="list"
          title="Not on any waitlists"
          description="When a resource is fully booked, you can join its waitlist. You will be offered a slot when one becomes available."
          action={
            <Link to={ROUTES.APP_RESOURCES} className="btn btn-outline">
              Browse resources
            </Link>
          }
        />
      ) : (
        <>
          {active.length > 0 && (
            <section aria-labelledby="active-wl-heading">
              <h2 id="active-wl-heading" className="section-label mono">
                Active queues
              </h2>
              <div className="booking-list">
                {active.map((entry) => (
                  <WaitlistCard
                    key={entry.id}
                    entry={entry}
                    onAcceptOffer={handleAcceptOffer}
                    onLeave={(e) => setLeaveModalEntry(e)}
                  />
                ))}
              </div>
            </section>
          )}

          {past.length > 0 && (
            <section aria-labelledby="past-wl-heading" style={{ marginTop: 'var(--space-8)' }}>
              <h2 id="past-wl-heading" className="section-label mono">
                Past entries
              </h2>
              <div className="booking-list">
                {past.map((entry) => (
                  <WaitlistCard key={entry.id} entry={entry} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <Modal
        isOpen={!!leaveModalEntry}
        onClose={() => setLeaveModalEntry(null)}
        title="Leave waitlist"
        size="small"
      >
        <p>
          You will lose your current position in the queue for{' '}
          <strong>{leaveModalEntry?.resourceName || 'this resource'}</strong>. This cannot be undone.
        </p>

        {leaveError && (
          <div className="notice notice--danger" role="alert">
            <Icon name="alert" size={16} />
            <div>{leaveError}</div>
          </div>
        )}

        <div className="modal-actions">
          <Button variant="outline" onClick={() => setLeaveModalEntry(null)} disabled={leaving}>
            Stay in queue
          </Button>
          <Button variant="danger" onClick={handleLeave} loading={leaving} disabled={leaving}>
            Leave waitlist
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default MyWaitlistsPage;
