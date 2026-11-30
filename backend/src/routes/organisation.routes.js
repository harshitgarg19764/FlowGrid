const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { requireOrgRole } = require('../middleware/roles');
const org = require('../controllers/organisation.controller');
const res_ = require('../controllers/resource.controller');
const booking = require('../controllers/booking.controller');
const waitlist = require('../controllers/waitlist.controller');

// All org routes require authentication
router.use(authenticate);

// ── Organisation CRUD ────────────────────────────────────────────────────────
router.post('/', org.registerOrganisation);
router.get('/me', org.getMyOrganisations);
router.get('/:id', org.getOrganisationById);
router.patch('/:id', requireOrgRole('ORG_OWNER', 'ORG_ADMIN'), org.updateOrganisation);

// ── Members ──────────────────────────────────────────────────────────────────
router.get('/:id/members', requireOrgRole(), org.getMembers);
router.post('/:id/members/invite', requireOrgRole('ORG_OWNER', 'ORG_ADMIN'), org.inviteMember);
router.delete('/:id/members/:memberId', requireOrgRole('ORG_OWNER', 'ORG_ADMIN'), org.removeMember);
router.patch('/:id/members/:memberId', requireOrgRole('ORG_OWNER', 'ORG_ADMIN'), org.updateMemberRole);

// ── Settings ─────────────────────────────────────────────────────────────────
router.get('/:id/settings', requireOrgRole(), org.getSettings);
router.patch('/:id/settings', requireOrgRole('ORG_OWNER', 'ORG_ADMIN'), org.updateSettings);

// ── Resources (org-scoped) ────────────────────────────────────────────────────
router.get('/:id/resources', requireOrgRole(), res_.getOrganisationResources);
router.post('/:id/resources', requireOrgRole('ORG_OWNER', 'ORG_ADMIN', 'ORG_STAFF'), res_.createResource);
router.patch('/:id/resources/:resourceId', requireOrgRole('ORG_OWNER', 'ORG_ADMIN', 'ORG_STAFF'), res_.updateResource);
router.delete('/:id/resources/:resourceId', requireOrgRole('ORG_OWNER', 'ORG_ADMIN'), res_.deleteResource);

// ── Bookings (org-scoped) — /pending MUST come before /:bookingId ─────────────
router.get('/:id/bookings/pending', requireOrgRole('ORG_OWNER', 'ORG_ADMIN', 'ORG_STAFF'), booking.getPendingApprovals);
router.get('/:id/bookings', requireOrgRole(), booking.getOrganisationBookings);
router.post('/:id/bookings/:bookingId/approve', requireOrgRole('ORG_OWNER', 'ORG_ADMIN', 'ORG_STAFF'), booking.approveBooking);
router.post('/:id/bookings/:bookingId/decline', requireOrgRole('ORG_OWNER', 'ORG_ADMIN', 'ORG_STAFF'), booking.declineBooking);

// ── Waitlist settings (org-scoped) ────────────────────────────────────────────
router.get('/:id/waitlist/settings', requireOrgRole(), waitlist.getWaitlistSettings);
router.patch('/:id/waitlist/settings', requireOrgRole('ORG_OWNER', 'ORG_ADMIN'), waitlist.updateWaitlistSettings);

module.exports = router;
