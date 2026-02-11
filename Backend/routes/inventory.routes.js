const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventory.controller');

// Get all items
router.get('/items', inventoryController.getAllItems);

// Create new item
router.post('/items', inventoryController.createItem);

// Get item by ID
router.get('/items/:id', inventoryController.getItemById);

// Get categories
router.get('/categories', inventoryController.getCategories);

// Get locations
router.get('/locations', inventoryController.getLocations);

// Get conditions
router.get('/conditions', inventoryController.getConditions);

module.exports = router;
