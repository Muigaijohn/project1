const express = require('express');
const router = express.Router();
const {
    getCrimeTypes,
    getWards,
    getWard,
    getUsers,
    getDashboardSummary
} = require('../controllers/metadataController');
const { requireAuth, requirePoliceOrAdmin } = require('../middleware/auth');

// Public routes
router.get('/crime-types', getCrimeTypes);
router.get('/wards', getWards);
router.get('/wards/:id', getWard);

// Protected routes
router.get('/users', requirePoliceOrAdmin, getUsers);
router.get('/dashboard-summary', requireAuth, getDashboardSummary);

module.exports = router;