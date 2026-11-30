import { useState } from 'react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Icon from '../../../components/ui/Icon';
import paymentService from '../paymentService';

/**
 * PaymentModal
 * Initiates payment for a booking. Calls the backend intent endpoint and
 * handles the redirect / confirmation flow.
 */
const PaymentModal = ({ bookingId, onClose, onSuccess }) => {
  const [step, setStep] = useState('confirm'); // 'confirm' | 'processing' | 'done' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  const handleInitiate = async () => {
    setStep('processing');
    setErrorMsg('');
    try {
      const intent = await paymentService.createPaymentIntent(bookingId);

      // If the backend returns a redirect URL (hosted payment page), open it
      if (intent?.redirectUrl) {
        window.location.href = intent.redirectUrl;
        return;
      }

      // If the backend returns a client_secret (Stripe-style), confirm it
      if (intent?.clientSecret) {
        // In a real integration you would call stripe.confirmPayment() here
        await paymentService.confirmPayment(intent.paymentId, {
          clientSecret: intent.clientSecret,
        });
        setStep('done');
        setTimeout(() => onSuccess?.(), 1200);
        return;
      }

      // Generic success
      setStep('done');
      setTimeout(() => onSuccess?.(), 1200);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Payment could not be initiated. Please try again.');
      setStep('error');
    }
  };

  const shortId = bookingId?.substring(0, 8) || bookingId;

  return (
    <Modal isOpen onClose={onClose} title="Complete payment" size="small">
      {step === 'confirm' && (
        <>
          <p>
            You are about to initiate payment for booking{' '}
            <span className="mono">#{shortId}</span>. You will be redirected to the
            secure payment page or prompted by your browser.
          </p>

          <div className="notice">
            <Icon name="lock" size={16} />
            <div>
              <strong className="notice-title">Secure payment</strong>
              FlowGrid never stores your card details. Payment is handled by our
              certified payment provider.
            </div>
          </div>

          <div className="modal-actions">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleInitiate}>
              <Icon name="zap" size={15} />
              Proceed to payment
            </Button>
          </div>
        </>
      )}

      {step === 'processing' && (
        <div style={{ textAlign: 'center', padding: 'var(--space-6) 0' }}>
          <Icon name="refresh" size={36} style={{ animation: 'spin 1s linear infinite', display: 'block', margin: '0 auto var(--space-4)' }} />
          <p>Connecting to payment provider…</p>
        </div>
      )}

      {step === 'done' && (
        <div style={{ textAlign: 'center', padding: 'var(--space-6) 0' }}>
          <Icon name="circleCheck" size={40} style={{ color: 'var(--color-success)', display: 'block', margin: '0 auto var(--space-4)' }} />
          <p>Payment confirmed! Closing…</p>
        </div>
      )}

      {step === 'error' && (
        <>
          <div className="notice notice--danger" role="alert">
            <Icon name="alert" size={18} />
            <div>
              <strong className="notice-title">Payment failed</strong>
              {errorMsg}
            </div>
          </div>

          <div className="modal-actions">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button variant="primary" onClick={handleInitiate}>
              Retry
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
};

export default PaymentModal;
