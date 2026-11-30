import Icon from '../../../components/ui/Icon';
import Button from '../../../components/ui/Button';
import StatusBadge from '../../../components/ui/StatusBadge';
import { formatDateTime } from '../../../utils/dateUtils';
import { formatCurrency } from '../../../utils/currencyUtils';
import { buildRoute } from '../../../constants/routes';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import paymentService from '../paymentService';

/**
 * PaymentCard
 * A single row in the payment history ledger.
 */
const PaymentCard = ({ payment, onPay, onRefreshList }) => {
  const [requesting, setRequesting] = useState(false);
  const [refundError, setRefundError] = useState('');

  const handleRefund = async () => {
    setRequesting(true);
    setRefundError('');
    try {
      await paymentService.requestRefund(payment.bookingId, 'Customer-requested refund');
      onRefreshList?.();
    } catch (err) {
      setRefundError(err.response?.data?.message || 'Could not request refund.');
    } finally {
      setRequesting(false);
    }
  };

  const shortId = payment.id?.substring(0, 8) || payment.id;
  const canRefund = payment.status === 'PAID' && !payment.refundRequested;
  const canPay = payment.status === 'PENDING' || payment.status === 'FAILED';
  const amountFormatted = payment.amount
    ? formatCurrency(payment.amount, payment.currency || 'USD')
    : 'No charge';

  return (
    <article className="booking-row" data-status={payment.status}>
      <div className="booking-row-head">
        <div>
          <h3>
            {payment.bookingId ? (
              <Link to={buildRoute.bookingDetails(payment.bookingId)}>
                {payment.resourceName || `Booking #${payment.bookingId?.substring(0, 8)}`}
              </Link>
            ) : (
              payment.resourceName || `Payment #${shortId}`
            )}
          </h3>
          <span className="booking-org">
            <Icon name="building" size={13} />
            {payment.organisationName || 'Affiliated organisation'}
          </span>
        </div>

        <StatusBadge status={payment.status || 'PENDING'} />
      </div>

      <dl className="booking-row-meta">
        <div>
          <dt className="meta-label">Amount</dt>
          <dd className="meta-value meta-value--total">{amountFormatted}</dd>
        </div>
        <div>
          <dt className="meta-label">Date</dt>
          <dd className="meta-value">
            {payment.createdAt ? formatDateTime(payment.createdAt) : '—'}
          </dd>
        </div>
        <div>
          <dt className="meta-label">Reference</dt>
          <dd className="meta-value mono">#{shortId}</dd>
        </div>
      </dl>

      {refundError && (
        <div className="notice notice--danger" role="alert" style={{ margin: 'var(--space-3) 0 0' }}>
          <Icon name="alert" size={15} />
          <div>{refundError}</div>
        </div>
      )}

      <div className="booking-row-foot">
        <span className="booking-ref mono">
          {payment.provider ? `via ${payment.provider}` : 'Platform payment'}
        </span>

        <div className="booking-row-actions">
          {canPay && onPay && (
            <Button variant="primary" size="sm" onClick={() => onPay(payment.bookingId)}>
              Pay now
            </Button>
          )}
          {canRefund && (
            <Button
              variant="ghost-danger"
              size="sm"
              onClick={handleRefund}
              loading={requesting}
              disabled={requesting}
            >
              Request refund
            </Button>
          )}
          {payment.status === 'REFUND_PENDING' && (
            <span className="meta-label" style={{ color: 'var(--color-warning)' }}>
              Refund pending
            </span>
          )}
        </div>
      </div>
    </article>
  );
};

export default PaymentCard;
