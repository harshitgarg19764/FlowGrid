const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { idempotencyCheck } = require('../middleware/idempotency');
const c = require('../controllers/booking.controller');

router.use(authenticate);

// /bookings/me must come before /bookings/:id
router.get('/me', c.getMyBookings);
router.post('/', idempotencyCheck, c.createBooking);
router.get('/:id', c.getBookingById);
router.post('/:id/cancel', c.cancelBooking);

module.exports = router;
