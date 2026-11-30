const Notification = require('../models/Notification');

/**
 * Fire-and-forget helper to create in-app notifications.
 * Errors are swallowed so notification failures never break core flows.
 *
 * @param {Object} opts
 * @param {ObjectId|string} opts.userId   - Recipient user ID
 * @param {string} opts.title
 * @param {string} opts.message
 * @param {string} [opts.type]            - BOOKING | PAYMENT | WAITLIST | SYSTEM | GENERAL
 * @param {ObjectId} [opts.relatedId]     - Related document ID
 * @param {string} [opts.relatedModel]    - Related model name
 */
const createNotification = async ({
  userId,
  title,
  message,
  type = 'GENERAL',
  relatedId,
  relatedModel,
}) => {
  try {
    await Notification.create({
      userId,
      title,
      message,
      type,
      relatedId,
      relatedModel,
    });
  } catch (err) {
    console.error('⚠️  Notification creation failed:', err.message);
  }
};

module.exports = { createNotification };
