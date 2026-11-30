const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    status: {
      type: String,
      enum: [
        'PENDING',
        'AUTHORIZED',
        'PAID',
        'FAILED',
        'REFUNDED',
        'REFUND_PENDING',
      ],
      default: 'PENDING',
    },
    // Reference from payment provider (e.g. Stripe PaymentIntent ID)
    providerRef: { type: String },
    refundReason: { type: String },
  },
  { timestamps: true }
);

paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ bookingId: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
