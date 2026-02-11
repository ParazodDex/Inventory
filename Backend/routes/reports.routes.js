const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth.middleware');
const reportsController = require('../controllers/reports.controller');

// All routes require authentication
router.use(verifyToken);

// Get overview analytics
router.get('/overview', reportsController.getOverviewAnalytics);

// Get borrowing statistics by period
router.get('/borrowing-stats', reportsController.getBorrowingStats);

// Get inventory trends by period
router.get('/inventory-trends', reportsController.getInventoryTrends);

// Get damaged/maintenance items report
router.get('/damaged-maintenance', reportsController.getDamagedMaintenanceReport);

// Get top borrowed items
router.get('/top-borrowed', reportsController.getTopBorrowedItems);

// Get category-wise report
router.get('/category', reportsController.getCategoryReport);

module.exports = router;
