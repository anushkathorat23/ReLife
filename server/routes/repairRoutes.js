const express = require('express');
const { updateRepair, deleteRepair } = require('../controllers/repairController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// All repair mutation endpoints require an authenticated user
router.use(authMiddleware);

router.put('/:id', updateRepair);
router.delete('/:id', deleteRepair);

module.exports = router;

