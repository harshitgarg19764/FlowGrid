const Booking = require('../models/Booking');
const Resource = require('../models/Resource');
const Payment = require('../models/Payment');
const OrganisationMember = require('../models/OrganisationMember');
const { createNotification } = require('../utils/notifications');

// POST /bookings
const createBooking = async (req, res, next) => {
  try {
    const { resourceId, startTime, endTime, notes } = req.body;

    const resource = await Resource.findById(resourceId);
    if (!resource) {
      return res
        .status(404)
        .json({ success: false, message: 'Resource not found' });
    }
    if (resource.status !== 'AVAILABLE') {
      return res
        .status(400)
        .json({ success: false, message: 'Resource is not currently available' });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (start >= end) {
      return res
        .status(400)
        .json({ success: false, message: 'endTime must be after startTime' });
    }

    // Conflict check — overlapping PENDING / APPROVED / CONFIRMED bookings
    const conflict = await Booking.findOne({
      resourceId,
      status: { $in: ['PENDING', 'APPROVED', 'CONFIRMED'] },
      $or: [
        { startTime: { $lt: end, $gte: start } },
        { endTime: { $gt: start, $lte: end } },
        { startTime: { $lte: start }, endTime: { $gte: end } },
      ],
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: 'Resource is already booked for the requested time slot',
      });
    }

    // Calculate cost
    const hours = (end - start) / (1000 * 60 * 60);
    const totalAmount = resource.isFree ? 0 : hours * resource.pricePerHour;

    const booking = await Booking.create({
      resourceId,
      organisationId: resource.organisationId,
      userId: req.user._id,
      startTime: start,
      endTime: end,
      totalAmount,
      notes,
      idempotencyKey: req.idempotencyKey || undefined,
      decisionDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await booking.populate([
      { path: 'resourceId', select: 'name category' },
      { path: 'organisationId', select: 'name' },
    ]);

    // Notify org owner about new request
    const orgOwner = await OrganisationMember.findOne({
      organisationId: resource.organisationId,
      role: 'ORG_OWNER',
    });
    if (orgOwner) {
      await createNotification({
        userId: orgOwner.userId,
        title: 'New Booking Request',
        message: `New booking request for "${resource.name}" by ${req.user.name}`,
        type: 'BOOKING',
        relatedId: booking._id,
        relatedModel: 'Booking',
      });
    }

    res.status(201).json({
      success: true,
      data: booking,
      message: 'Booking request submitted successfully',
    });
  } catch (err) {
    next(err);
  }
};

// GET /bookings/me
const getMyBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = { userId: req.user._id };
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('resourceId', 'name category imageUrl location')
        .populate('organisationId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Booking.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: bookings,
      meta: { total, page: Number(page), limit: Number(limit) },
    });
  } catch (err) {
    next(err);
  }
};

// GET /bookings/:id
const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('resourceId')
      .populate('organisationId', 'name settings')
      .populate('userId', 'name email');

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Booking not found' });
    }

    // Only booking owner, org members, or platform admin can view
    const isOwner =
      booking.userId._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'PLATFORM_ADMIN';

    if (!isOwner && !isAdmin) {
      const isMember = await OrganisationMember.findOne({
        organisationId: booking.organisationId._id,
        userId: req.user._id,
      });
      if (!isMember) {
        return res
          .status(403)
          .json({ success: false, message: 'Access denied' });
      }
    }

    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
};

// POST /bookings/:id/cancel
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate(
      'resourceId',
      'name'
    );
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Booking not found' });
    }

    if (booking.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own bookings',
      });
    }

    const cancellableStatuses = ['PENDING', 'APPROVED', 'CONFIRMED'];
    if (!cancellableStatuses.includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a booking with status "${booking.status}"`,
      });
    }

    booking.status = 'CANCELLED';
    booking.cancelReason = req.body.reason || '';
    await booking.save();

    await createNotification({
      userId: req.user._id,
      title: 'Booking Cancelled',
      message: `Your booking for "${booking.resourceId?.name}" has been cancelled.`,
      type: 'BOOKING',
      relatedId: booking._id,
      relatedModel: 'Booking',
    });

    res.json({ success: true, data: booking, message: 'Booking cancelled' });
  } catch (err) {
    next(err);
  }
};

// GET /organisations/:id/bookings
const getOrganisationBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = { organisationId: req.params.id };
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('resourceId', 'name category')
        .populate('userId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Booking.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: bookings,
      meta: { total, page: Number(page), limit: Number(limit) },
    });
  } catch (err) {
    next(err);
  }
};

// GET /organisations/:id/bookings/pending
const getPendingApprovals = async (req, res, next) => {
  try {
    const bookings = await Booking.find({
      organisationId: req.params.id,
      status: 'PENDING',
    })
      .populate('resourceId', 'name category pricePerHour isFree')
      .populate('userId', 'name email')
      .sort({ createdAt: 1 }); // oldest first

    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
};

// POST /organisations/:id/bookings/:bookingId/approve
const approveBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      organisationId: req.params.id,
    }).populate('resourceId');

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Booking not found' });
    }
    if (booking.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: 'Only pending bookings can be approved',
      });
    }

    // Free resource → CONFIRMED immediately; paid → APPROVED (awaiting payment)
    const newStatus = booking.resourceId.isFree ? 'CONFIRMED' : 'APPROVED';
    booking.status = newStatus;
    await booking.save();

    // Create payment record for paid resources
    if (!booking.resourceId.isFree && booking.totalAmount > 0) {
      await Payment.create({
        bookingId: booking._id,
        userId: booking.userId,
        amount: booking.totalAmount,
        currency: 'USD',
        status: 'PENDING',
      });
    }

    const paymentNote = !booking.resourceId.isFree
      ? ' Please complete payment to confirm your booking.'
      : '';

    await createNotification({
      userId: booking.userId,
      title: 'Booking Approved ✅',
      message: `Your booking for "${booking.resourceId.name}" has been approved.${paymentNote}`,
      type: 'BOOKING',
      relatedId: booking._id,
      relatedModel: 'Booking',
    });

    res.json({ success: true, data: booking, message: 'Booking approved' });
  } catch (err) {
    next(err);
  }
};

// POST /organisations/:id/bookings/:bookingId/decline
const declineBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      organisationId: req.params.id,
    }).populate('resourceId', 'name');

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Booking not found' });
    }
    if (booking.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: 'Only pending bookings can be declined',
      });
    }

    booking.status = 'DECLINED';
    booking.declineReason = req.body.reason || '';
    await booking.save();

    await createNotification({
      userId: booking.userId,
      title: 'Booking Declined',
      message: `Your booking for "${booking.resourceId?.name}" was declined.${
        req.body.reason ? ` Reason: ${req.body.reason}` : ''
      }`,
      type: 'BOOKING',
      relatedId: booking._id,
      relatedModel: 'Booking',
    });

    res.json({ success: true, data: booking, message: 'Booking declined' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getOrganisationBookings,
  getPendingApprovals,
  approveBooking,
  declineBooking,
};
