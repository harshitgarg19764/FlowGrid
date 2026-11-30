const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: true,
    },
    organisationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organisation',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: {
      type: String,
      enum: [
        'PENDING',
        'APPROVED',
        'CONFIRMED',
        'DECLINED',
        'CANCELLED',
        'COMPLETED',
        'EXPIRED',
      ],
      default: 'PENDING',
    },
    totalAmount: { type: Number, default: 0 },
    notes: { type: String },
    declineReason: { type: String },
    cancelReason: { type: String },
    decisionDeadline: { type: Date },
    // Idempotency key to prevent duplicate booking submissions
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

bookingSchema.index({ resourceId: 1, startTime: 1, endTime: 1 });
bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ organisationId: 1, status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
