const Waitlist = require('../models/Waitlist');
const Resource = require('../models/Resource');
const Organisation = require('../models/Organisation');
const { createNotification } = require('../utils/notifications');

// POST /waitlists
const joinWaitlist = async (req, res, next) => {
  try {
    const { resourceId, requestedDate, startTime, endTime } = req.body;

    const resource = await Resource.findById(resourceId);
    if (!resource) {
      return res
        .status(404)
        .json({ success: false, message: 'Resource not found' });
    }

    const dateKey = new Date(requestedDate);

    // Prevent duplicate waitlist entries for same user/resource/date
    const existing = await Waitlist.findOne({
      resourceId,
      userId: req.user._id,
      requestedDate: dateKey,
      status: { $in: ['ACTIVE', 'OFFERED'] },
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You are already on the waitlist for this resource on that date',
      });
    }

    // Count others already waiting for this slot
    const ahead = await Waitlist.countDocuments({
      resourceId,
      requestedDate: dateKey,
      status: { $in: ['ACTIVE', 'OFFERED'] },
    });

    const entry = await Waitlist.create({
      resourceId,
      organisationId: resource.organisationId,
      userId: req.user._id,
      requestedDate: dateKey,
      startTime: startTime ? new Date(startTime) : undefined,
      endTime: endTime ? new Date(endTime) : undefined,
      position: ahead + 1,
    });

    await createNotification({
      userId: req.user._id,
      title: 'Added to Waitlist',
      message: `You are #${ahead + 1} on the waitlist for "${resource.name}"`,
      type: 'WAITLIST',
      relatedId: entry._id,
      relatedModel: 'Waitlist',
    });

    res.status(201).json({
      success: true,
      data: entry,
      message: `Added to waitlist at position #${ahead + 1}`,
    });
  } catch (err) {
    next(err);
  }
};

// GET /waitlists/me
const getMyWaitlists = async (req, res, next) => {
  try {
    const waitlists = await Waitlist.find({ userId: req.user._id })
      .populate('resourceId', 'name category imageUrl location')
      .populate('organisationId', 'name')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: waitlists });
  } catch (err) {
    next(err);
  }
};

// GET /waitlists/:id
const getWaitlistPosition = async (req, res, next) => {
  try {
    const entry = await Waitlist.findOne({
      _id: req.params.id,
      userId: req.user._id,
    })
      .populate('resourceId', 'name category')
      .populate('organisationId', 'name');

    if (!entry) {
      return res
        .status(404)
        .json({ success: false, message: 'Waitlist entry not found' });
    }

    // Recalculate live position
    const position = await Waitlist.countDocuments({
      resourceId: entry.resourceId,
      requestedDate: entry.requestedDate,
      status: 'ACTIVE',
      createdAt: { $lte: entry.createdAt },
    });

    res.json({ success: true, data: { ...entry.toObject(), position } });
  } catch (err) {
    next(err);
  }
};

// DELETE /waitlists/:id
const leaveWaitlist = async (req, res, next) => {
  try {
    const entry = await Waitlist.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!entry) {
      return res
        .status(404)
        .json({ success: false, message: 'Waitlist entry not found' });
    }
    res.json({ success: true, message: 'Left waitlist' });
  } catch (err) {
    next(err);
  }
};

// POST /waitlists/:id/offers/:offerId/accept
const acceptOffer = async (req, res, next) => {
  try {
    const entry = await Waitlist.findOne({
      _id: req.params.id,
      userId: req.user._id,
      offerId: req.params.offerId,
      status: 'OFFERED',
    });

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found or already used',
      });
    }
    if (entry.offerExpiresAt && entry.offerExpiresAt < new Date()) {
      entry.status = 'EXPIRED';
      await entry.save();
      return res
        .status(400)
        .json({ success: false, message: 'This offer has expired' });
    }

    entry.status = 'ACCEPTED';
    await entry.save();

    res.json({
      success: true,
      data: entry,
      message: 'Offer accepted — proceed to create a booking',
    });
  } catch (err) {
    next(err);
  }
};

// GET /organisations/:id/waitlist/settings
const getWaitlistSettings = async (req, res, next) => {
  try {
    const org = await Organisation.findById(req.params.id, 'settings');
    if (!org) {
      return res
        .status(404)
        .json({ success: false, message: 'Organisation not found' });
    }
    res.json({
      success: true,
      data: { waitlistEnabled: org.settings.waitlistEnabled },
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /organisations/:id/waitlist/settings
const updateWaitlistSettings = async (req, res, next) => {
  try {
    const { waitlistEnabled } = req.body;
    const org = await Organisation.findByIdAndUpdate(
      req.params.id,
      { 'settings.waitlistEnabled': waitlistEnabled },
      { new: true }
    );
    if (!org) {
      return res
        .status(404)
        .json({ success: false, message: 'Organisation not found' });
    }
    res.json({
      success: true,
      data: { waitlistEnabled: org.settings.waitlistEnabled },
      message: 'Waitlist settings updated',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  joinWaitlist,
  getMyWaitlists,
  getWaitlistPosition,
  leaveWaitlist,
  acceptOffer,
  getWaitlistSettings,
  updateWaitlistSettings,
};
