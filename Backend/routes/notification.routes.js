const express = require('express');
const router = express.Router();
const { 
  getNotifications, 
  getNotificationCounts,
  markAsRead,
  dismissNotification,
  refreshNotifications
} = require('../controllers/notification.controller');
const { verifyToken } = require('../middleware/auth.middleware');

// All notification routes require authentication
router.use(verifyToken);

// Get all notifications
router.get('/all', getNotifications);

// Get notification counts
router.get('/counts', getNotificationCounts);

// Refresh notifications manually
router.post('/refresh', refreshNotifications);

// Mark notification as read
router.patch('/:id/read', markAsRead);

// Dismiss notification
router.patch('/:id/dismiss', dismissNotification);

module.exports = router;
