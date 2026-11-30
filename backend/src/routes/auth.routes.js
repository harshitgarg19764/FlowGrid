const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
  ],
  c.register
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  c.login
);

router.post('/logout', authenticate, c.logout);
router.get('/me', authenticate, c.me);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email is required')],
  c.forgotPassword
);

router.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Token is required'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters'),
  ],
  c.resetPassword
);

module.exports = router;
