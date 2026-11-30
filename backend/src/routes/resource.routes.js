const router = require('express').Router();
const c = require('../controllers/resource.controller');

// Public resource endpoints (no authentication required)
router.get('/', c.getResources);
router.get('/:id', c.getResourceById);
router.get('/:id/availability', c.getAvailability);

module.exports = router;
