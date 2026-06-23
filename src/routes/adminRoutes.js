const express = require('express');
const { requireAdmin } = require('../middleware/authMiddleware');
const {
  getDashboard,
  vehicleIn,
  vehicleOut,
  getHistory,
  getRecords
} = require('../controllers/parkingController');

const router = express.Router();

router.use(requireAdmin);
router.get('/dashboard', getDashboard);
router.get('/history', getHistory);
router.get('/records', getRecords);
router.post('/vehicle-in', vehicleIn);
router.post('/vehicle-out', vehicleOut);

module.exports = router;
