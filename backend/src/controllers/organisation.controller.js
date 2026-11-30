const Organisation = require('../models/Organisation');
const OrganisationMember = require('../models/OrganisationMember');
const User = require('../models/User');
const { createNotification } = require('../utils/notifications');

// POST /organisations
const registerOrganisation = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    const org = await Organisation.create({
      name,
      description,
      ownerId: req.user._id,
    });

    // Creator automatically becomes ORG_OWNER
    await OrganisationMember.create({
      organisationId: org._id,
      userId: req.user._id,
      role: 'ORG_OWNER',
    });

    res.status(201).json({
      success: true,
      data: org,
      message: 'Organisation registered successfully',
    });
  } catch (err) {
    next(err);
  }
};

// GET /organisations/me
const getMyOrganisations = async (req, res, next) => {
  try {
    const memberships = await OrganisationMember.find({
      userId: req.user._id,
    }).populate('organisationId');

    const data = memberships
      .filter((m) => m.organisationId) // guard against orphaned memberships
      .map((m) => ({
        ...m.organisationId.toObject(),
        memberRole: m.role,
      }));

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// GET /organisations/:id
const getOrganisationById = async (req, res, next) => {
  try {
    const org = await Organisation.findById(req.params.id).populate(
      'ownerId',
      'name email'
    );
    if (!org) {
      return res
        .status(404)
        .json({ success: false, message: 'Organisation not found' });
    }
    res.json({ success: true, data: org });
  } catch (err) {
    next(err);
  }
};

// PATCH /organisations/:id
const updateOrganisation = async (req, res, next) => {
  try {
    const { name, description, status } = req.body;
    const org = await Organisation.findByIdAndUpdate(
      req.params.id,
      { name, description, status },
      { new: true, runValidators: true }
    );
    if (!org) {
      return res
        .status(404)
        .json({ success: false, message: 'Organisation not found' });
    }
    res.json({ success: true, data: org, message: 'Organisation updated' });
  } catch (err) {
    next(err);
  }
};

// GET /organisations/:id/members
const getMembers = async (req, res, next) => {
  try {
    const members = await OrganisationMember.find({
      organisationId: req.params.id,
    }).populate('userId', 'name email createdAt');
    res.json({ success: true, data: members });
  } catch (err) {
    next(err);
  }
};

// POST /organisations/:id/members/invite
const inviteMember = async (req, res, next) => {
  try {
    const { email, role = 'ORG_MEMBER' } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No user found with that email address',
      });
    }

    const existing = await OrganisationMember.findOne({
      organisationId: req.params.id,
      userId: user._id,
    });
    if (existing) {
      return res
        .status(409)
        .json({ success: false, message: 'User is already a member' });
    }

    const member = await OrganisationMember.create({
      organisationId: req.params.id,
      userId: user._id,
      role,
    });

    const org = await Organisation.findById(req.params.id, 'name');
    await createNotification({
      userId: user._id,
      title: 'Organisation Invitation',
      message: `You have been added to "${org?.name || 'an organisation'}" as ${role}.`,
      type: 'SYSTEM',
      relatedId: req.params.id,
      relatedModel: 'Organisation',
    });

    res
      .status(201)
      .json({ success: true, data: member, message: 'Member invited' });
  } catch (err) {
    next(err);
  }
};

// DELETE /organisations/:id/members/:memberId
const removeMember = async (req, res, next) => {
  try {
    const member = await OrganisationMember.findOneAndDelete({
      organisationId: req.params.id,
      userId: req.params.memberId,
    });
    if (!member) {
      return res
        .status(404)
        .json({ success: false, message: 'Member not found' });
    }
    res.json({ success: true, message: 'Member removed' });
  } catch (err) {
    next(err);
  }
};

// PATCH /organisations/:id/members/:memberId
const updateMemberRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const member = await OrganisationMember.findOneAndUpdate(
      { organisationId: req.params.id, userId: req.params.memberId },
      { role },
      { new: true, runValidators: true }
    );
    if (!member) {
      return res
        .status(404)
        .json({ success: false, message: 'Member not found' });
    }
    res.json({ success: true, data: member, message: 'Role updated' });
  } catch (err) {
    next(err);
  }
};

// GET /organisations/:id/settings
const getSettings = async (req, res, next) => {
  try {
    const org = await Organisation.findById(req.params.id, 'settings');
    if (!org) {
      return res
        .status(404)
        .json({ success: false, message: 'Organisation not found' });
    }
    res.json({ success: true, data: org.settings });
  } catch (err) {
    next(err);
  }
};

// PATCH /organisations/:id/settings
const updateSettings = async (req, res, next) => {
  try {
    const allowedFields = [
      'bookingApprovalRequired',
      'maxBookingDurationHours',
      'advanceBookingDays',
      'cancellationPolicyHours',
      'waitlistEnabled',
    ];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[`settings.${field}`] = req.body[field];
      }
    });

    const org = await Organisation.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true }
    );
    if (!org) {
      return res
        .status(404)
        .json({ success: false, message: 'Organisation not found' });
    }
    res.json({
      success: true,
      data: org.settings,
      message: 'Settings updated',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerOrganisation,
  getMyOrganisations,
  getOrganisationById,
  updateOrganisation,
  getMembers,
  inviteMember,
  removeMember,
  updateMemberRole,
  getSettings,
  updateSettings,
};
