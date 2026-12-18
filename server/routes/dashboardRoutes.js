const express = require('express');
const { getDashboardStats } = require('../controllers/dashboardController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// All dashboard endpoints require an authenticated user
router.use(authMiddleware);

router.get('/stats', getDashboardStats);

module.exports = router;
