const OrganisationMember = require('../models/OrganisationMember');

/**
 * requirePlatformAdmin — only PLATFORM_ADMIN users pass
 */
const requirePlatformAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'PLATFORM_ADMIN') {
    return res
      .status(403)
      .json({ success: false, message: 'Platform admin access required' });
  }
  next();
};

/**
 * requireOrgRole(...roles) — checks membership in the org identified by req.params.id.
 * Accepts an empty list to allow ANY org member.
 * PLATFORM_ADMIN bypasses all org-role checks.
 */
const requireOrgRole = (...orgRoles) => {
  return async (req, res, next) => {
    try {
      // Platform admins bypass org restrictions
      if (req.user.role === 'PLATFORM_ADMIN') return next();

      const organisationId = req.params.id;
      if (!organisationId) {
        return res
          .status(400)
          .json({ success: false, message: 'Organisation ID is required' });
      }

      const membership = await OrganisationMember.findOne({
        organisationId,
        userId: req.user._id,
      });

      if (!membership) {
        return res.status(403).json({
          success: false,
          message: 'You are not a member of this organisation',
        });
      }

      if (orgRoles.length > 0 && !orgRoles.includes(membership.role)) {
        return res.status(403).json({
          success: false,
          message: `Requires one of: ${orgRoles.join(', ')}`,
        });
      }

      req.membership = membership;
      next();
    } catch (err) {
      next(err);
    }
  };
};

module.exports = { requirePlatformAdmin, requireOrgRole };
