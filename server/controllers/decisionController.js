const mongoose = require('mongoose');
const Product = require('../models/Product');
const Repair = require('../models/Repair');
const DecisionRecord = require('../models/DecisionRecord');
const { evaluateRepairVsReplace } = require('../utils/decisionRules');
const { getRequestBody } = require('../utils/validators');

function parseNumericInput(value) {
  if (typeof value === 'boolean') return NaN;
  if (typeof value === 'string' && value.trim() === '') return NaN;
  return Number(value);
}

function formatDecisionRecord(recordDoc) {
  const doc = typeof recordDoc.toObject === 'function' ? recordDoc.toObject() : recordDoc;
  return {
    id: doc._id.toString(),
    ownerId: doc.ownerId.toString(),
    productId: doc.productId.toString(),
    estimatedRepairCost: doc.estimatedRepairCost,
    estimatedReplacementCost: doc.estimatedReplacementCost,
    decision: doc.decision,
    decisionReason: doc.decisionReason,
    createdAt: doc.createdAt,
  };
}

async function findOwnedProductOrFail(productId, userId, res) {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    res.status(400).json({
      success: false,
      message: 'Invalid product identifier.',
      errors: [],
    });
    return null;
  }

  const product = await Product.findOne({ _id: productId, ownerId: userId });
  if (!product) {
    res.status(404).json({
      success: false,
      message: 'Product not found.',
      errors: [],
    });
    return null;
  }

  return product;
}

/**
 * POST /api/products/:id/decision (Private)
 * Evaluates Repair vs Replace using PRD rules R1-R6 and saves a DecisionRecord only when save=true.
 */
async function evaluateProductDecision(req, res, next) {
  try {
    const product = await findOwnedProductOrFail(req.params.id, req.userId, res);
    if (!product) return undefined;

    const body = getRequestBody(req.body);
    if (!body) {
      return res.status(400).json({
        success: false,
        message: 'A JSON object is required.',
        errors: ['Request body must be a JSON object.'],
      });
    }

    const {
      estimatedRepairCost,
      estimatedReplacementCost,
      remainingLifespan,
      replacementLifespan,
      save = false,
    } = body;

    const errors = [];

    const repairCost = parseNumericInput(estimatedRepairCost);
    if (!Number.isFinite(repairCost) || repairCost < 0) {
      errors.push('Estimated repair cost must be 0 or higher.');
    }

    const replacementCost = parseNumericInput(estimatedReplacementCost);
    if (!Number.isFinite(replacementCost) || replacementCost <= 0) {
      errors.push('Estimated replacement cost must be greater than 0.');
    }

    let parsedRemainingLife = null;
    if (remainingLifespan !== undefined && remainingLifespan !== null && remainingLifespan !== '') {
      parsedRemainingLife = parseNumericInput(remainingLifespan);
      if (!Number.isFinite(parsedRemainingLife) || parsedRemainingLife <= 0) {
        errors.push('Estimated remaining lifespan must be greater than 0 years.');
      }
    }

    let parsedReplacementLife = null;
    if (
      replacementLifespan !== undefined &&
      replacementLifespan !== null &&
      replacementLifespan !== ''
    ) {
      parsedReplacementLife = parseNumericInput(replacementLifespan);
      if (!Number.isFinite(parsedReplacementLife) || parsedReplacementLife <= 0) {
        errors.push('Replacement lifespan must be greater than 0 years.');
      }
    }

    if (typeof save !== 'boolean') {
      errors.push('Save flag must be a boolean value.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    // Aggregate stored repair history from MongoDB (never trust totals from client)
    const repairs = await Repair.find({
      ownerId: req.userId,
      productId: product._id,
    }).lean();

    const historicalRepairTotal = repairs
      .filter((r) => r.repairStatus === 'Completed')
      .reduce((sum, r) => sum + Number(r.repairCost || 0), 0);

    const evaluation = evaluateRepairVsReplace({
      nextRepairCost: repairCost,
      replacementCost,
      condition: product.condition,
      repairCount: repairs.length,
      historicalRepairTotal,
      remainingLifespanYears: parsedRemainingLife,
      replacementLifespanYears: parsedReplacementLife,
    });

    if (!evaluation) {
      return res.status(400).json({
        success: false,
        message: 'Unable to evaluate decision with the provided estimates.',
        errors: [],
      });
    }

    let record = null;
    if (save === true) {
      const created = await DecisionRecord.create({
        ownerId: req.userId,
        productId: product._id,
        estimatedRepairCost: evaluation.estimatedRepairCost,
        estimatedReplacementCost: evaluation.estimatedReplacementCost,
        decision: evaluation.recommendation,
        decisionReason: evaluation.reason,
      });
      record = formatDecisionRecord(created);
    }

    return res.status(save === true ? 201 : 200).json({
      success: true,
      saved: save === true,
      evaluation,
      record,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/products/:id/decision-history (Private)
 * Returns saved DecisionRecord entries for an owned product, newest first.
 */
async function getDecisionHistory(req, res, next) {
  try {
    const product = await findOwnedProductOrFail(req.params.id, req.userId, res);
    if (!product) return undefined;

    const records = await DecisionRecord.find({
      ownerId: req.userId,
      productId: product._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    const decisionHistory = records.map(formatDecisionRecord);

    return res.status(200).json({
      success: true,
      count: decisionHistory.length,
      decisionHistory,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  evaluateProductDecision,
  getDecisionHistory,
};
