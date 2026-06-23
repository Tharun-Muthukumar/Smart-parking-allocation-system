const express = require('express');
const { getVehicleStatus, getPublicSlotSummary } = require('../controllers/parkingController');

const router = express.Router();

router.get('/vehicle-status', getVehicleStatus);
router.get('/slot-summary', getPublicSlotSummary);

module.exports = router;
