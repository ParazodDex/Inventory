const express = require('express');
const router = express.Router();
const borrowController = require('../controllers/borrow.controller');
const { verifyToken } = require('../middleware/auth.middleware');

// Borrow transactions routes
router.get('/transactions', borrowController.getAllBorrowTransactions);
router.post('/request', verifyToken, borrowController.createBorrowRequest);
router.put('/return/:id', verifyToken, borrowController.returnItem);
router.get('/overdue', borrowController.getOverdueTransactions);

// Borrowers routes
router.get('/borrowers', borrowController.getAllBorrowers);
router.post('/borrowers', borrowController.createBorrower);

// Items routes
router.get('/available-items', borrowController.getAvailableItems);

module.exports = router;
