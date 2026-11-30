const mongoose = require('mongoose');

const organisationMemberSchema = new mongoose.Schema(
  {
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
    role: {
      type: String,
      enum: ['ORG_OWNER', 'ORG_ADMIN', 'ORG_STAFF', 'ORG_MEMBER'],
      default: 'ORG_MEMBER',
    },
  },
  {
    timestamps: { createdAt: 'joinedAt', updatedAt: false },
  }
);

// A user can only belong to an org once
organisationMemberSchema.index(
  { organisationId: 1, userId: 1 },
  { unique: true }
);

module.exports = mongoose.model('OrganisationMember', organisationMemberSchema);
