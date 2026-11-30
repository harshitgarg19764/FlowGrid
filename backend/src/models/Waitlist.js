const mongoose = require('mongoose');

const waitlistSchema = new mongoose.Schema(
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
    requestedDate: { type: Date, required: true },
    startTime: { type: Date },
    endTime: { type: Date },
    position: { type: Number },
    status: {
      type: String,
      enum: ['ACTIVE', 'OFFERED', 'ACCEPTED', 'EXPIRED'],
      default: 'ACTIVE',
    },
    offerId: { type: String },
    offerExpiresAt: { type: Date },
  },
  { timestamps: true }
);

waitlistSchema.index({ resourceId: 1, requestedDate: 1, status: 1 });
waitlistSchema.index({ userId: 1 });

module.exports = mongoose.model('Waitlist', waitlistSchema);
