const Booking = require('../models/Booking');

/**
 * Checks the Idempotency-Key header.
 * If a booking with that key already exists for this user, return it immediately.
 * Otherwise, attach the key to req.idempotencyKey for the controller to store.
 */
const idempotencyCheck = async (req, res, next) => {
  const key = req.headers['idempotency-key'];
  if (!key) return next();

  try {
    const existing = await Booking.findOne({
      idempotencyKey: key,
      userId: req.user._id,
    }).populate('resourceId organisationId');

    if (existing) {
      return res.status(200).json({
        success: true,
        data: existing,
        message: 'Duplicate request — returning existing booking',
      });
    }

    req.idempotencyKey = key;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { idempotencyCheck };
