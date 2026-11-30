const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { requirePlatformAdmin } = require('../middleware/roles');
const c = require('../controllers/admin.controller');

router.use(authenticate, requirePlatformAdmin);

router.get('/organisations', c.getAllOrganisations);
router.post('/organisations', c.createOrganisation);
router.patch('/organisations/:id', c.updateOrganisation);

router.get('/users', c.getAllUsers);
router.patch('/users/:id', c.updateUser);

router.get('/stats', c.getPlatformStats);
router.get('/audit-logs', c.getAuditLogs);

module.exports = router;
