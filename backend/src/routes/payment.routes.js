const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const c = require('../controllers/payment.controller');

router.use(authenticate);

// /payments/me must come before /payments/:paymentId
router.get('/me', c.getPaymentHistory);
router.post('/bookings/:bookingId/intent', c.createPaymentIntent);
router.get('/bookings/:bookingId', c.getPaymentStatus);
router.post('/bookings/:bookingId/refund', c.requestRefund);
router.post('/:paymentId/confirm', c.confirmPayment);

module.exports = router;
