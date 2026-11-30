const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const c = require('../controllers/notification.controller');

router.use(authenticate);

// /notifications/unread/count and /notifications/read-all must come before /:id
router.get('/unread/count', c.getUnreadCount);
router.patch('/read-all', c.markAllAsRead);
router.get('/', c.getNotifications);
router.patch('/:id/read', c.markAsRead);
router.delete('/:id', c.deleteNotification);

module.exports = router;
