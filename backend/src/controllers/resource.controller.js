const Resource = require('../models/Resource');
const Booking = require('../models/Booking');

// GET /resources
const getResources = async (req, res, next) => {
  try {
    const { category, isFree, search, page = 1, limit = 20 } = req.query;
    const filter = { status: 'AVAILABLE' };

    if (category) filter.category = new RegExp(`^${category}$`, 'i');
    if (isFree !== undefined) filter.isFree = isFree === 'true';
    if (search) filter.name = { $regex: search, $options: 'i' };

    const skip = (Number(page) - 1) * Number(limit);
    const [resources, total] = await Promise.all([
      Resource.find(filter)
        .populate('organisationId', 'name')
        .skip(skip)
        .limit(Number(limit))
        .sort({ createdAt: -1 }),
      Resource.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: resources,
      meta: { total, page: Number(page), limit: Number(limit) },
    });
  } catch (err) {
    next(err);
  }
};

// GET /resources/:id
const getResourceById = async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id).populate(
      'organisationId',
      'name description'
    );
    if (!resource) {
      return res
        .status(404)
        .json({ success: false, message: 'Resource not found' });
    }
    res.json({ success: true, data: resource });
  } catch (err) {
    next(err);
  }
};

// GET /resources/:id/availability?startDate=&endDate=
const getAvailability = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'startDate and endDate query params are required',
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    const bookedSlots = await Booking.find({
      resourceId: req.params.id,
      status: { $in: ['PENDING', 'APPROVED', 'CONFIRMED'] },
      $or: [
        { startTime: { $gte: start, $lt: end } },
        { endTime: { $gt: start, $lte: end } },
        { startTime: { $lte: start }, endTime: { $gte: end } },
      ],
    }).select('startTime endTime status');

    res.json({ success: true, data: { bookedSlots } });
  } catch (err) {
    next(err);
  }
};

// POST /organisations/:id/resources
const createResource = async (req, res, next) => {
  try {
    const pricePerHour = Number(req.body.pricePerHour) || 0;
    const resource = await Resource.create({
      ...req.body,
      organisationId: req.params.id,
      pricePerHour,
      isFree: pricePerHour === 0,
    });
    res
      .status(201)
      .json({ success: true, data: resource, message: 'Resource created' });
  } catch (err) {
    next(err);
  }
};

// PATCH /organisations/:id/resources/:resourceId
const updateResource = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.pricePerHour !== undefined) {
      updates.isFree = Number(updates.pricePerHour) === 0;
    }

    const resource = await Resource.findOneAndUpdate(
      { _id: req.params.resourceId, organisationId: req.params.id },
      updates,
      { new: true, runValidators: true }
    );
    if (!resource) {
      return res
        .status(404)
        .json({ success: false, message: 'Resource not found' });
    }
    res.json({ success: true, data: resource, message: 'Resource updated' });
  } catch (err) {
    next(err);
  }
};

// DELETE /organisations/:id/resources/:resourceId
const deleteResource = async (req, res, next) => {
  try {
    const resource = await Resource.findOneAndDelete({
      _id: req.params.resourceId,
      organisationId: req.params.id,
    });
    if (!resource) {
      return res
        .status(404)
        .json({ success: false, message: 'Resource not found' });
    }
    res.json({ success: true, message: 'Resource deleted' });
  } catch (err) {
    next(err);
  }
};

// GET /organisations/:id/resources
const getOrganisationResources = async (req, res, next) => {
  try {
    const filter = { organisationId: req.params.id };
    if (req.query.status) filter.status = req.query.status;

    const resources = await Resource.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: resources });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getResources,
  getResourceById,
  getAvailability,
  createResource,
  updateResource,
  deleteResource,
  getOrganisationResources,
};
