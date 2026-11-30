const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const c = require('../controllers/waitlist.controller');

router.use(authenticate);

// /waitlists/me must come before /waitlists/:id
router.get('/me', c.getMyWaitlists);
router.post('/', c.joinWaitlist);
router.get('/:id', c.getWaitlistPosition);
router.delete('/:id', c.leaveWaitlist);
router.post('/:id/offers/:offerId/accept', c.acceptOffer);

module.exports = router;
