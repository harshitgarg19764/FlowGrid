const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    organisationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organisation',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    category: { type: String, trim: true },
    location: { type: String, trim: true },
    pricePerHour: { type: Number, default: 0, min: 0 },
    isFree: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['AVAILABLE', 'UNAVAILABLE', 'MAINTENANCE'],
      default: 'AVAILABLE',
    },
    capacity: { type: Number, default: 1, min: 1 },
    imageUrl: { type: String },
  },
  { timestamps: true }
);

resourceSchema.index({ organisationId: 1, status: 1 });

module.exports = mongoose.model('Resource', resourceSchema);
