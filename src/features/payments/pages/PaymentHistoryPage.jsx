import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import paymentService from '../paymentService';
import PaymentCard from '../components/PaymentCard';
import PaymentModal from '../components/PaymentModal';
import Loader from '../../../components/ui/Loader';
import EmptyState from '../../../components/ui/EmptyState';
import Icon from '../../../components/ui/Icon';
import { ROUTES } from '../../../constants/routes';

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'PAID', label: 'Paid' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'REFUNDED', label: 'Refunded' },
  { key: 'FAILED', label: 'Failed' },
];

/**
 * PaymentHistoryPage
 * Full ledger of the user's payment transactions with filter tabs and refund actions.
 */
const PaymentHistoryPage = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [payModalBookingId, setPayModalBookingId] = useState(null);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await paymentService.getPaymentHistory();
      setPayments(Array.isArray(data) ? data : data?.payments || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load payment history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const filtered = payments.filter((p) => {
    if (activeFilter === 'ALL') return true;
    return p.status === activeFilter;
  });

  const totals = {
    paid: payments.filter((p) => p.status === 'PAID').reduce((sum, p) => sum + (p.amount || 0), 0),
    currency: payments[0]?.currency || 'USD',
  };

  return (
    <div className="page page--mid">
      <header className="page-head">
        <div>
          <h1>Payments</h1>
          <p className="page-lede">
            Every transaction associated with your bookings — charges, holds, and refunds.
          </p>
        </div>

        <div className="page-head-aside">
          <span className="page-head-figure">
            {loading
              ? '—'
              : new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: totals.currency,
                }).format(totals.paid / 100)}
          </span>
          <span className="page-head-caption">total paid</span>
        </div>
      </header>

      {error && (
        <div className="notice notice--danger" role="alert">
          <Icon name="alert" size={18} />
          <div>
            <strong className="notice-title">Could not load payments</strong>
            {error}
          </div>
        </div>
      )}

      <div className="tabs" role="group" aria-label="Filter payments">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`tab ${activeFilter === f.key ? 'active' : ''}`}
            aria-pressed={activeFilter === f.key}
            onClick={() => setActiveFilter(f.key)}
          >
            {f.label}
            <span className="tab-count">
              {f.key === 'ALL' ? payments.length : payments.filter((p) => p.status === f.key).length}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-block">
          <Loader size="large" text="Loading payment history" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="activity"
          title={activeFilter === 'ALL' ? 'No payments yet' : `No ${activeFilter.toLowerCase()} payments`}
          description={
            activeFilter === 'ALL'
              ? 'When a booking requires payment, the charge record will appear here.'
              : 'Try another filter to find what you are looking for.'
          }
          action={
            <Link to={ROUTES.APP_BOOKINGS} className="btn btn-outline">
              View bookings
            </Link>
          }
        />
      ) : (
        <div className="booking-list">
          {filtered.map((payment) => (
            <PaymentCard
              key={payment.id}
              payment={payment}
              onPay={(bookingId) => setPayModalBookingId(bookingId)}
              onRefreshList={fetchPayments}
            />
          ))}
        </div>
      )}

      {payModalBookingId && (
        <PaymentModal
          bookingId={payModalBookingId}
          onClose={() => setPayModalBookingId(null)}
          onSuccess={() => {
            setPayModalBookingId(null);
            fetchPayments();
          }}
        />
      )}
    </div>
  );
};

export default PaymentHistoryPage;
