const mongoose = require('mongoose');

const organisationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
    },
    settings: {
      bookingApprovalRequired: { type: Boolean, default: true },
      maxBookingDurationHours: { type: Number, default: 8 },
      advanceBookingDays: { type: Number, default: 30 },
      cancellationPolicyHours: { type: Number, default: 24 },
      waitlistEnabled: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Organisation', organisationSchema);
