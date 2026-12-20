
const mongoose = require('mongoose');
const Product = require('../models/Product');
const ConditionHistory = require('../models/ConditionHistory');
const { PRODUCT_CONDITIONS } = require('../utils/constants');
const { getRequestBody, isNotFutureDate } = require('../utils/validators');
const { runMongoTransaction } = require('../utils/transactions');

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
 * Inserts a condition history entry and updates Product.condition
 * only when the new entry is the latest chronologically.
 */
async function addConditionUpdate(req, res, next) {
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

    const condition =
      typeof body.condition === 'string' ? body.condition.trim() : '';
    const rawDate =
      body.updateDate !== undefined ? body.updateDate : body.updatedDate;
    const parsedDate = parseOptionalDate(rawDate);

    const errors = [];
    if (!PRODUCT_CONDITIONS.includes(condition)) {
      errors.push('Condition must be Excellent, Good, Fair, Poor, or Damaged.');
    }
    if (!parsedDate) {
      errors.push('Please provide a valid update date.');
    }
    if (
      body.notes !== undefined &&
      body.notes !== null &&
      typeof body.notes !== 'string'
    ) {
      errors.push('Notes must be text.');
    }
    if (parsedDate && !isNotFutureDate(parsedDate)) {
      errors.push('Condition update date cannot be in the future.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
    let entry;

    const transaction = await runMongoTransaction(async (session) => {
      const created = await ConditionHistory.create(
        [
          {
            ownerId: req.userId,
            productId: product._id,
            condition,
            updatedDate: parsedDate,
            notes,
          },
        ],
        { session }
      );

      entry = created[0];

      // Find the latest condition history entry inside the transaction.
      const latestEntry = await ConditionHistory.findOne({
        ownerId: req.userId,
        productId: product._id,
      })
        .sort({ updatedDate: -1, createdAt: -1 })
        .session(session);

      // Update the product condition to match the latest history entry.
      const latestCondition = latestEntry
        ? latestEntry.condition
        : condition;

      const update = await Product.updateOne(
        {
          _id: product._id,
          ownerId: req.userId,
          condition: product.condition,
        },
        { $set: { condition: latestCondition } },
        { session, runValidators: true }
      );

      if (update.matchedCount !== 1) {
        const err = new Error(
          'Product condition changed concurrently. Please retry.'
        );
        err.statusCode = 409;
        throw err;
      }
    });

    if (!transaction.supported) {
      return res.status(503).json({
        success: false,
        message: 'Condition updates require MongoDB transaction support.',
        errors: [],
      });
    }

    return res.status(201).json({
      success: true,
      entry: formatConditionEntry(entry),
      condition,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getConditionHistory,
  addConditionUpdate,
};
