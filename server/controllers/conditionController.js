const mongoose = require('mongoose');
const Product = require('../models/Product');
const ConditionHistory = require('../models/ConditionHistory');
const { PRODUCT_CONDITIONS } = require('../utils/constants');

function parseOptionalDate(value) {
  if (value === null || value === undefined || value === '') {
    return new Date();
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed;
}

function formatConditionEntry(entryDoc) {
  const doc = typeof entryDoc.toObject === 'function' ? entryDoc.toObject() : entryDoc;
  return {
    id: doc._id.toString(),
    ownerId: doc.ownerId.toString(),
    productId: doc.productId.toString(),
    condition: doc.condition,
    updatedDate: doc.updatedDate,
    notes: doc.notes || '',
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

  const product = await Product.findById(productId);
  if (!product) {
    res.status(404).json({
      success: false,
      message: 'Product not found.',
      errors: [],
    });
    return null;
  }

  if (product.ownerId.toString() !== userId) {
    res.status(403).json({
      success: false,
      message: 'You do not have permission to access condition history for this product.',
      errors: [],
    });
    return null;
  }

  return product;
}

/**
 * GET /api/products/:id/condition-history (Private)
 * Returns condition history for an owned product, newest first.
 */
async function getConditionHistory(req, res, next) {
  try {
    const product = await findOwnedProductOrFail(req.params.id, req.userId, res);
    if (!product) return undefined;

    const entries = await ConditionHistory.find({
      ownerId: req.userId,
      productId: product._id,
    })
      .sort({ updatedDate: -1, createdAt: -1 })
      .lean();

    const conditionHistory = entries.map(formatConditionEntry);

    return res.status(200).json({
      success: true,
      count: conditionHistory.length,
      conditionHistory,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/products/:id/condition-history (Private)
 * Inserts a new ConditionHistory entry and updates Product.condition.
 */
async function addConditionUpdate(req, res, next) {
  try {
    const product = await findOwnedProductOrFail(req.params.id, req.userId, res);
    if (!product) return undefined;

    const condition =
      typeof req.body.condition === 'string' ? req.body.condition.trim() : '';
    const rawDate =
      req.body.updateDate !== undefined ? req.body.updateDate : req.body.updatedDate;
    const parsedDate = parseOptionalDate(rawDate);

    const errors = [];
    if (!PRODUCT_CONDITIONS.includes(condition)) {
      errors.push('Condition must be Excellent, Good, Fair, Poor, or Damaged.');
    }
    if (!parsedDate) {
      errors.push('Please provide a valid update date.');
    }
    if (
      req.body.notes !== undefined &&
      req.body.notes !== null &&
      typeof req.body.notes !== 'string'
    ) {
      errors.push('Notes must be text.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const notes = typeof req.body.notes === 'string' ? req.body.notes.trim() : '';

    const entry = await ConditionHistory.create({
      ownerId: req.userId,
      productId: product._id,
      condition,
      updatedDate: parsedDate,
      notes,
    });

    product.condition = condition;
    await product.save();

    return res.status(201).json({
      success: true,
      entry: formatConditionEntry(entry),
      condition: product.condition,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getConditionHistory,
  addConditionUpdate,
};
