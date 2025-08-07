const express = require('express');
const router = express.Router();
const {
    getCrimeIncidents,
    getCrimeIncident,
    createCrimeIncident,
    updateCrimeIncident,
    deleteCrimeIncident,
    getCrimeStatistics,
    getCrimeHotspots
} = require('../controllers/crimeController');
const { requireAuth, requirePoliceOrAdmin } = require('../middleware/auth');

// Public routes (read-only access for viewing crime data)
router.get('/incidents', getCrimeIncidents);
router.get('/incidents/:id', getCrimeIncident);
router.get('/statistics', getCrimeStatistics);
router.get('/hotspots', getCrimeHotspots);

// Protected routes (require authentication)
router.post('/incidents', requireAuth, createCrimeIncident);
router.put('/incidents/:id', requireAuth, updateCrimeIncident);
router.delete('/incidents/:id', requireAuth, deleteCrimeIncident);

module.exports = router;