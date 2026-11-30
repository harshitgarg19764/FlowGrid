const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['BOOKING', 'PAYMENT', 'WAITLIST', 'SYSTEM', 'GENERAL'],
      default: 'GENERAL',
    },
    isRead: { type: Boolean, default: false },
    // Optional reference to related document
    relatedId: { type: mongoose.Schema.Types.ObjectId },
    relatedModel: { type: String },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
