const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const OrganisationMember = require('../models/OrganisationMember');

const getUserWithMemberships = async (user) => {
  const memberships = await OrganisationMember.find({ userId: user._id })
    .populate('organisationId', 'name');

  return {
    ...user.toJSON(),
    organisationMemberships: memberships
      .filter((membership) => membership.organisationId)
      .map(({ organisationId, role }) => ({
        organisationId: String(organisationId._id),
        organisationName: organisationId.name,
        role,
      })),
  };
};

const generateToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// POST /auth/register
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ success: false, message: errors.array()[0].msg });
    }

    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res
        .status(409)
        .json({ success: false, message: 'Email is already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash });
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      data: { token, user },
      message: 'Registration successful',
    });
  } catch (err) {
    next(err);
  }
};

// POST /auth/login
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ success: false, message: errors.array()[0].msg });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !user.isActive) {
      return res
        .status(401)
        .json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: 'Invalid email or password' });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      data: { token, user: await getUserWithMemberships(user) },
      message: 'Login successful',
    });
  } catch (err) {
    next(err);
  }
};

// POST /auth/logout
const logout = async (req, res) => {
  // Frontend clears localStorage; we just acknowledge
  res.json({ success: true, message: 'Logged out successfully' });
};

// GET /auth/me
const me = async (req, res, next) => {
  try {
    res.json({ success: true, data: await getUserWithMemberships(req.user) });
  } catch (err) {
    next(err);
  }
};

// POST /auth/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Always return the same response to avoid user enumeration
    const genericMessage =
      'If that email is registered you will receive a reset link shortly';

    if (!user) {
      return res.json({ success: true, message: genericMessage });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 min
    await user.save();

    // In production: send email with link containing rawToken
    console.log(
      `[DEV] Password reset token for ${email}: ${rawToken}`
    );

    res.json({
      success: true,
      message: genericMessage,
      // Expose token only in development for easy testing
      ...(process.env.NODE_ENV === 'development' && {
        devResetToken: rawToken,
      }),
    });
  } catch (err) {
    next(err);
  }
};

// POST /auth/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is invalid or has expired',
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    const jwtToken = generateToken(user._id);
    res.json({
      success: true,
      data: { token: jwtToken, user },
      message: 'Password reset successful',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, logout, me, forgotPassword, resetPassword };
