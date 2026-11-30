const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const { createNotification } = require('../utils/notifications');

// POST /payments/bookings/:bookingId/intent
const createPaymentIntent = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.bookingId).populate(
      'resourceId',
      'name'
    );
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Booking not found' });
    }
    if (booking.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (booking.status !== 'APPROVED') {
      return res.status(400).json({
        success: false,
        message: 'Booking must be in APPROVED status before payment',
      });
    }

    // Reuse existing payment record or create one
    let payment = await Payment.findOne({ bookingId: booking._id });
    if (!payment) {
      payment = await Payment.create({
        bookingId: booking._id,
        userId: req.user._id,
        amount: booking.totalAmount,
        currency: 'USD',
        status: 'PENDING',
      });
    }

    // Simulated payment intent (replace with Stripe/etc. in production)
    const paymentIntent = {
      paymentId: payment._id,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      // Mock client secret — in production this comes from your payment provider
      clientSecret: `mock_secret_${payment._id}_${Date.now()}`,
    };

    res.json({ success: true, data: paymentIntent });
  } catch (err) {
    next(err);
  }
};

// GET /payments/bookings/:bookingId
const getPaymentStatus = async (req, res, next) => {
  try {
    const payment = await Payment.findOne({
      bookingId: req.params.bookingId,
    }).populate('bookingId', 'status totalAmount');
    if (!payment) {
      return res
        .status(404)
        .json({ success: false, message: 'Payment not found' });
    }
    res.json({ success: true, data: payment });
  } catch (err) {
    next(err);
  }
};

// GET /payments/me
const getPaymentHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [payments, total] = await Promise.all([
      Payment.find({ userId: req.user._id })
        .populate({
          path: 'bookingId',
          populate: { path: 'resourceId', select: 'name category' },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Payment.countDocuments({ userId: req.user._id }),
    ]);

    res.json({
      success: true,
      data: payments,
      meta: { total, page: Number(page), limit: Number(limit) },
    });
  } catch (err) {
    next(err);
  }
};

// POST /payments/bookings/:bookingId/refund
const requestRefund = async (req, res, next) => {
  try {
    const payment = await Payment.findOne({
      bookingId: req.params.bookingId,
    });
    if (!payment) {
      return res
        .status(404)
        .json({ success: false, message: 'Payment not found' });
    }
    if (payment.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (!['PAID', 'AUTHORIZED'].includes(payment.status)) {
      return res.status(400).json({
        success: false,
        message: 'Payment is not in a refundable state',
      });
    }

    payment.status = 'REFUND_PENDING';
    payment.refundReason = req.body.reason || '';
    await payment.save();

    await createNotification({
      userId: req.user._id,
      title: 'Refund Requested',
      message:
        'Your refund request has been received and is being reviewed.',
      type: 'PAYMENT',
      relatedId: payment._id,
      relatedModel: 'Payment',
    });

    res.json({
      success: true,
      data: payment,
      message: 'Refund request submitted',
    });
  } catch (err) {
    next(err);
  }
};

// POST /payments/:paymentId/confirm
const confirmPayment = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment) {
      return res
        .status(404)
        .json({ success: false, message: 'Payment not found' });
    }

    // Simulate payment provider confirmation
    payment.status = 'PAID';
    payment.providerRef =
      req.body.providerRef || `mock_ref_${Date.now()}`;
    await payment.save();

    // Update booking to CONFIRMED
    await Booking.findByIdAndUpdate(payment.bookingId, {
      status: 'CONFIRMED',
    });

    await createNotification({
      userId: payment.userId,
      title: 'Payment Confirmed 🎉',
      message:
        'Your payment was successful. Your booking is now confirmed!',
      type: 'PAYMENT',
      relatedId: payment._id,
      relatedModel: 'Payment',
    });

    res.json({
      success: true,
      data: payment,
      message: 'Payment confirmed — booking is now CONFIRMED',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createPaymentIntent,
  getPaymentStatus,
  getPaymentHistory,
  requestRefund,
  confirmPayment,
};
