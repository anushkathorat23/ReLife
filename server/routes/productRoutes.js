const express = require('express');
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const {
  getProductRepairs,
  createRepair,
} = require('../controllers/repairController');
const {
  getConditionHistory,
  addConditionUpdate,
} = require('../controllers/conditionController');
const {
  evaluateProductDecision,
  getDecisionHistory,
} = require('../controllers/decisionController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// All product endpoints require an authenticated user
router.use(authMiddleware);

router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/', createProduct);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);

// Product-scoped repair tracking routes
router.get('/:id/repairs', getProductRepairs);
router.post('/:id/repairs', createRepair);

// Product-scoped condition tracking routes
router.get('/:id/condition-history', getConditionHistory);
router.post('/:id/condition-history', addConditionUpdate);

// Product-scoped decision support routes
router.post('/:id/decision', evaluateProductDecision);
router.get('/:id/decision-history', getDecisionHistory);

module.exports = router;
