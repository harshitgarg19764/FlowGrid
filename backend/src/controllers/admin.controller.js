const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Organisation = require('../models/Organisation');
const OrganisationMember = require('../models/OrganisationMember');
const Resource = require('../models/Resource');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');

// GET /admin/organisations
const getAllOrganisations = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const skip = (Number(page) - 1) * Number(limit);
    const [orgs, total] = await Promise.all([
      Organisation.find(filter)
        .populate('ownerId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Organisation.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: orgs,
      meta: { total, page: Number(page), limit: Number(limit) },
    });
  } catch (err) {
    next(err);
  }
};

// POST /admin/organisations
const createOrganisation = async (req, res, next) => {
  try {
    const { name, description, ownerEmail } = req.body;

    let owner = req.user;
    if (ownerEmail) {
      owner = await User.findOne({ email: ownerEmail });
      if (!owner) {
        return res
          .status(404)
          .json({ success: false, message: 'Owner user not found' });
      }
    }

    const org = await Organisation.create({
      name,
      description,
      ownerId: owner._id,
    });
    await OrganisationMember.create({
      organisationId: org._id,
      userId: owner._id,
      role: 'ORG_OWNER',
    });

    res.status(201).json({
      success: true,
      data: org,
      message: 'Organisation created',
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /admin/organisations/:id
const updateOrganisation = async (req, res, next) => {
  try {
    const org = await Organisation.findByIdAndUpdate(
      req.params.id,
      req.body,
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

// GET /admin/users
const getAllUsers = async (req, res, next) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: users,
      meta: { total, page: Number(page), limit: Number(limit) },
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /admin/users/:id
const updateUser = async (req, res, next) => {
  try {
    const { name, email, role, isActive, password } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (role !== undefined) updates.role = role;
    if (isActive !== undefined) updates.isActive = isActive;
    if (password) updates.passwordHash = await bcrypt.hash(password, 12);

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, data: user, message: 'User updated' });
  } catch (err) {
    next(err);
  }
};

// GET /admin/stats
const getPlatformStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalOrgs,
      totalResources,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      revenueAgg,
    ] = await Promise.all([
      User.countDocuments(),
      Organisation.countDocuments(),
      Resource.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'PENDING' }),
      Booking.countDocuments({ status: 'CONFIRMED' }),
      Booking.countDocuments({ status: 'CANCELLED' }),
      Payment.aggregate([
        { $match: { status: 'PAID' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalOrgs,
        totalResources,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        cancelledBookings,
        totalRevenue: revenueAgg[0]?.total || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /admin/audit-logs
const getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const bookings = await Booking.find()
      .populate('userId', 'name email')
      .populate('resourceId', 'name')
      .populate('organisationId', 'name')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const logs = bookings.map((b) => ({
      id: b._id,
      action: `Booking ${b.status}`,
      user: b.userId,
      resource: b.resourceId,
      organisation: b.organisationId,
      amount: b.totalAmount,
      timestamp: b.updatedAt,
    }));

    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllOrganisations,
  createOrganisation,
  updateOrganisation,
  getAllUsers,
  updateUser,
  getPlatformStats,
  getAuditLogs,
};
