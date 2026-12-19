const mongoose = require('mongoose');
const Product = require('../models/Product');
const Repair = require('../models/Repair');
const ConditionHistory = require('../models/ConditionHistory');
const DecisionRecord = require('../models/DecisionRecord');
const { PRODUCT_CATEGORIES, PRODUCT_CONDITIONS } = require('../utils/constants');
const { getRequestBody, isNotFutureDate } = require('../utils/validators');
const { computeWarrantyInfo } = require('../utils/warranty');
const { runMongoTransaction } = require('../utils/transactions');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseDateInput(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed;
}

function parseNumericInput(value) {
  if (typeof value === 'boolean') return NaN;
  if (typeof value === 'string' && value.trim() === '') return NaN;
  return Number(value);
}

/**
 * Validates and extracts only whitelisted Product fields.
 * Never reads ownerId from request input.
 */
function validateAndSanitizeProduct(body, existingProduct = null) {
  const isUpdate = Boolean(existingProduct);
  const errors = [];
  const data = {};

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'productName')) {
    const productName = typeof body.productName === 'string' ? body.productName.trim() : '';
    if (productName.length < 2 || productName.length > 100) {
      errors.push('Product name must be between 2 and 100 characters.');
    } else {
      data.productName = productName;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'brand')) {
    const brand = typeof body.brand === 'string' ? body.brand.trim() : '';
    if (!brand) {
      errors.push('Brand is required.');
    } else if (brand.length > 80) {
      errors.push('Brand cannot exceed 80 characters.');
    } else {
      data.brand = brand;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'modelNumber')) {
    if (body.modelNumber !== undefined && body.modelNumber !== null && typeof body.modelNumber !== 'string') {
      errors.push('Model number must be text.');
    } else {
      data.modelNumber = typeof body.modelNumber === 'string' ? body.modelNumber.trim() : '';
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'serialNumber')) {
    if (
      body.serialNumber !== undefined &&
      body.serialNumber !== null &&
      typeof body.serialNumber !== 'string'
    ) {
      errors.push('Serial number must be text.');
    } else {
      data.serialNumber = typeof body.serialNumber === 'string' ? body.serialNumber.trim() : '';
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'category')) {
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    if (!PRODUCT_CATEGORIES.includes(category)) {
      errors.push('Invalid product category.');
    } else {
      data.category = category;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'purchaseDate')) {
    const parsedDate = parseDateInput(body.purchaseDate);
    if (parsedDate === null || parsedDate === undefined) {
      errors.push('Please provide a valid purchase date.');
    } else if (!isNotFutureDate(parsedDate)) {
      errors.push('Purchase date cannot be in the future.');
    } else {
      data.purchaseDate = parsedDate;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'purchasePrice')) {
    const price = parseNumericInput(body.purchasePrice);
    if (!Number.isFinite(price) || price < 0) {
      errors.push('Purchase price must be 0 or higher.');
    } else {
      data.purchasePrice = price;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'warrantyStart')) {
    const parsedStart = parseDateInput(body.warrantyStart);
    if (parsedStart === undefined) {
      errors.push('Warranty start date must be a valid date.');
    } else {
      data.warrantyStart = parsedStart;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'warrantyEnd')) {
    const parsedEnd = parseDateInput(body.warrantyEnd);
    if (parsedEnd === undefined) {
      errors.push('Warranty end date must be a valid date.');
    } else {
      data.warrantyEnd = parsedEnd;
    }
  }

  const effectiveWarrantyStart = Object.prototype.hasOwnProperty.call(data, 'warrantyStart')
    ? data.warrantyStart
    : existingProduct?.warrantyStart || null;
  const effectiveWarrantyEnd = Object.prototype.hasOwnProperty.call(data, 'warrantyEnd')
    ? data.warrantyEnd
    : existingProduct?.warrantyEnd || null;

  if (
    effectiveWarrantyStart &&
    effectiveWarrantyEnd &&
    new Date(effectiveWarrantyEnd).getTime() < new Date(effectiveWarrantyStart).getTime()
  ) {
    errors.push('Warranty end date must not be before warranty start date.');
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'condition')) {
    const condition =
      !isUpdate && body.condition === undefined
        ? 'Good'
        : typeof body.condition === 'string'
          ? body.condition.trim()
          : '';
    if (!PRODUCT_CONDITIONS.includes(condition)) {
      errors.push('Invalid product condition.');
    } else {
      data.condition = condition;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'expectedLifespan')) {
    if (
      body.expectedLifespan === undefined ||
      body.expectedLifespan === null ||
      body.expectedLifespan === ''
    ) {
      data.expectedLifespan = null;
    } else {
      const lifespan = parseNumericInput(body.expectedLifespan);
      if (!Number.isFinite(lifespan) || lifespan <= 0) {
        errors.push('Expected lifespan must be greater than 0 years.');
      } else {
        data.expectedLifespan = lifespan;
      }
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'description')) {
    if (
      body.description !== undefined &&
      body.description !== null &&
      typeof body.description !== 'string'
    ) {
      errors.push('Description must be text.');
    } else {
      const description = typeof body.description === 'string' ? body.description.trim() : '';
      if (description.length > 500) {
        errors.push('Description cannot exceed 500 characters.');
      } else {
        data.description = description;
      }
    }
  }

  return { errors, data };
}

/**
 * Computes repair totals, repair counts, dynamic warranty status, and latest saved decision
 * without storing computed values inside the Product collection.
 */
async function enrichProducts(products, userId) {
  if (!products.length) return [];

  const productIds = products.map((p) => p._id);
  const ownerObjectId = new mongoose.Types.ObjectId(userId);

  const [repairStatsRows, decisionRows] = await Promise.all([
    Repair.aggregate([
      {
        $match: {
          ownerId: ownerObjectId,
          productId: { $in: productIds },
        },
      },
      {
        $group: {
          _id: {
            productId: '$productId',
            repairStatus: '$repairStatus',
          },
          totalCost: { $sum: '$repairCost' },
          count: { $sum: 1 },
        },
      },
    ]),
    DecisionRecord.find({
      ownerId: ownerObjectId,
      productId: { $in: productIds },
    })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const repairMap = new Map();
  for (const row of repairStatsRows) {
    const pid = row._id.productId.toString();
    const status = row._id.repairStatus;
    const entry = repairMap.get(pid) || {
      totalRepairCost: 0,
      pendingRepairCost: 0,
      repairCount: 0,
      completedRepairCount: 0,
      hasPendingRepair: false,
    };

    entry.repairCount += row.count;
    if (status === 'Completed') {
      entry.totalRepairCost += row.totalCost;
      entry.completedRepairCount += row.count;
    } else {
      entry.pendingRepairCost += row.totalCost;
      entry.hasPendingRepair = true;
    }

    repairMap.set(pid, entry);
  }

  const latestDecisionMap = new Map();
  for (const d of decisionRows) {
    const pid = d.productId.toString();
    if (!latestDecisionMap.has(pid)) {
      latestDecisionMap.set(pid, {
        id: d._id.toString(),
        productId: pid,
        estimatedRepairCost: d.estimatedRepairCost,
        estimatedReplacementCost: d.estimatedReplacementCost,
        decision: d.decision,
        decisionReason: d.decisionReason,
        createdAt: d.createdAt,
      });
    }
  }

  return products.map((productDoc) => {
    const doc = typeof productDoc.toObject === 'function' ? productDoc.toObject() : productDoc;
    const id = doc._id.toString();
    const repairStats = repairMap.get(id) || {
      totalRepairCost: 0,
      pendingRepairCost: 0,
      repairCount: 0,
      completedRepairCount: 0,
      hasPendingRepair: false,
    };
    const warrantyInfo = computeWarrantyInfo(doc.warrantyEnd);

    return {
      id,
      ownerId: doc.ownerId.toString(),
      productName: doc.productName,
      brand: doc.brand,
      modelNumber: doc.modelNumber || '',
      serialNumber: doc.serialNumber || '',
      category: doc.category,
      purchaseDate: doc.purchaseDate,
      purchasePrice: doc.purchasePrice,
      warrantyStart: doc.warrantyStart || null,
      warrantyEnd: doc.warrantyEnd || null,
      condition: doc.condition,
      expectedLifespan: doc.expectedLifespan ?? null,
      description: doc.description || '',
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      totalRepairCost: repairStats.totalRepairCost,
      pendingRepairCost: repairStats.pendingRepairCost,
      repairCount: repairStats.repairCount,
      completedRepairCount: repairStats.completedRepairCount,
      hasPendingRepair: repairStats.hasPendingRepair,
      warrantyStatus: warrantyInfo.status,
      warrantyDaysRemaining: warrantyInfo.daysRemaining,
      latestDecision: latestDecisionMap.get(id) || null,
    };
  });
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
 * GET /api/products (Private)
 * Filters by authenticated ownerId and supports search, category, condition, warranty, sort, order.
 */
async function getProducts(req, res, next) {
  try {
    const {
      search = '',
      category = '',
      condition = '',
      warranty = '',
      sort = 'newest',
      order = 'desc',
    } = req.query;

    const query = { ownerId: req.userId };

    if (typeof category === 'string' && category.trim() && category.trim() !== 'All') {
      query.category = category.trim();
    }

    if (typeof condition === 'string' && condition.trim() && condition.trim() !== 'All') {
      query.condition = condition.trim();
    }

    if (typeof search === 'string' && search.trim()) {
      const safePattern = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { productName: safePattern },
        { brand: safePattern },
        { modelNumber: safePattern },
      ];
    }

    const rawProducts = await Product.find(query).sort({ createdAt: -1 }).lean();
    let products = await enrichProducts(rawProducts, req.userId);

    if (typeof warranty === 'string' && warranty.trim() && warranty.trim() !== 'All') {
      const targetWarranty = warranty.trim();
      products = products.filter((p) => p.warrantyStatus === targetWarranty);
    }

    const sortDir = order === 'asc' ? 1 : -1;
    products.sort((a, b) => {
      if (sort === 'repairCost') {
        return (a.totalRepairCost - b.totalRepairCost) * sortDir;
      }
      if (sort === 'purchaseDate') {
        return (new Date(a.purchaseDate).getTime() - new Date(b.purchaseDate).getTime()) * sortDir;
      }
      if (sort === 'age') {
        const ageA = Date.now() - new Date(a.purchaseDate).getTime();
        const ageB = Date.now() - new Date(b.purchaseDate).getTime();
        return (ageA - ageB) * sortDir;
      }
      if (sort === 'name') {
        return a.productName.localeCompare(b.productName) * sortDir;
      }
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * sortDir;
    });

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (err) {
    return next(err);
  }
}

function formatINR(value) {
  const amount = Number(value) || 0;
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function buildProductTimeline(product, repairs = [], conditionEntries = [], decisionEntries = []) {
  const events = [];

  if (product.purchaseDate) {
    events.push({
      id: `reg-${product.id}`,
      type: 'registration',
      title: `Registered ${product.productName}`,
      date: product.purchaseDate,
      description: `Purchased for ${formatINR(product.purchasePrice)} · Initial condition: ${product.condition}`,
    });
  }

  if (product.warrantyStart) {
    events.push({
      id: `war-start-${product.id}`,
      type: 'warranty',
      title: 'Warranty coverage started',
      date: product.warrantyStart,
      description: 'User-entered warranty start date.',
    });
  }

  if (product.warrantyEnd) {
    events.push({
      id: `war-end-${product.id}`,
      type: 'warranty',
      title: 'Warranty coverage ends',
      date: product.warrantyEnd,
      description: 'User-recorded warranty expiration date.',
    });
  }

  repairs.forEach((r) => {
    events.push({
      id: r._id ? r._id.toString() : r.id,
      type: 'repair',
      title: `Repair (${r.repairStatus}): ${r.issueDescription}`,
      date: r.repairDate,
      description: `Cost ${formatINR(r.repairCost)}${r.serviceCenter ? ` · ${r.serviceCenter}` : ''}`,
    });
  });

  conditionEntries.forEach((c) => {
    events.push({
      id: c._id ? c._id.toString() : c.id,
      type: 'condition',
      title: `Condition updated to ${c.condition}`,
      date: c.updatedDate,
      description: c.notes || 'Condition recorded by user.',
    });
  });

  decisionEntries.forEach((d) => {
    events.push({
      id: d._id ? d._id.toString() : d.id,
      type: 'decision',
      title: `Decision saved: ${d.decision}`,
      date: d.createdAt,
      description: d.decisionReason,
    });
  });

  return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

/**
 * GET /api/products/:id (Private)
 * Returns a single owned product with dynamic warranty, repair, lifecycle summary, and timeline.
 */
async function getProductById(req, res, next) {
  try {
    const product = await findOwnedProductOrFail(req.params.id, req.userId, res);
    if (!product) return undefined;

    const [enrichedList, repairs, conditionEntries, decisionEntries] = await Promise.all([
      enrichProducts([product], req.userId),
      Repair.find({ ownerId: req.userId, productId: product._id }).lean(),
      ConditionHistory.find({ ownerId: req.userId, productId: product._id }).lean(),
      DecisionRecord.find({ ownerId: req.userId, productId: product._id }).lean(),
    ]);

    const enriched = enrichedList[0];
    const timeline = buildProductTimeline(enriched, repairs, conditionEntries, decisionEntries);
    const lifecycleSummary = {
      purchaseDate: enriched.purchaseDate,
      purchasePrice: enriched.purchasePrice,
      totalRepairCost: enriched.totalRepairCost,
      pendingRepairCost: enriched.pendingRepairCost,
      repairCount: enriched.repairCount,
      completedRepairCount: enriched.completedRepairCount,
      condition: enriched.condition,
      warrantyStatus: enriched.warrantyStatus,
      warrantyDaysRemaining: enriched.warrantyDaysRemaining,
      latestDecision: enriched.latestDecision,
    };

    return res.status(200).json({
      success: true,
      product: enriched,
      lifecycleSummary,
      timeline,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/products (Private)
 * Registers a product owned by req.userId and creates its initial condition-history entry.
 */
async function createProduct(req, res, next) {
  try {
    const body = getRequestBody(req.body);
    if (!body) {
      return res.status(400).json({
        success: false,
        message: 'A JSON object is required.',
        errors: ['Request body must be a JSON object.'],
      });
    }

    const { errors, data } = validateAndSanitizeProduct(body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const recordInitialCondition = async (product, session) => {
      const conditionEntry = {
        ownerId: req.userId,
        productId: product._id,
        condition: product.condition,
        updatedDate: new Date(),
        notes: 'Initial condition recorded at registration.',
      };
      if (session) {
        await ConditionHistory.create([conditionEntry], { session });
      } else {
        await ConditionHistory.create(conditionEntry);
      }
    };

    let product;
    const transaction = await runMongoTransaction(async (session) => {
      [product] = await Product.create([{ ...data, ownerId: req.userId }], { session });
      await recordInitialCondition(product, session);
      return product;
    });

    if (!transaction.supported) {
      product = await Product.create({ ...data, ownerId: req.userId });
      try {
        await recordInitialCondition(product, null);
      } catch (err) {
        await Product.deleteOne({ _id: product._id, ownerId: req.userId });
        throw err;
      }
    }

    const [enriched] = await enrichProducts([product], req.userId);

    return res.status(201).json({
      success: true,
      product: enriched,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/products/:id (Private)
 * Partially or fully updates an owned product.
 */
async function updateProduct(req, res, next) {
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

    const { errors, data } = validateAndSanitizeProduct(body, product);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid product fields were provided to update.',
        errors: [],
      });
    }

    const conditionChanged =
      Object.prototype.hasOwnProperty.call(data, 'condition') &&
      data.condition !== product.condition;
    if (conditionChanged) {
      const transaction = await runMongoTransaction(async (session) => {
        const update = await Product.updateOne(
          { _id: product._id, ownerId: req.userId },
          { $set: data },
          { session, runValidators: true }
        );
        if (update.matchedCount !== 1) {
          const err = new Error('Product not found.');
          err.statusCode = 404;
          throw err;
        }
        await ConditionHistory.create(
          [{
            ownerId: req.userId,
            productId: product._id,
            condition: data.condition,
            updatedDate: new Date(),
            notes: 'Condition updated with product details.',
          }],
          { session }
        );
      });
      if (!transaction.supported) {
        return res.status(503).json({
          success: false,
          message: 'Condition updates require MongoDB transaction support.',
          errors: [],
        });
      }
      Object.assign(product, data);
    } else {
      Object.assign(product, data);
      await product.save();
    }

    const [enriched] = await enrichProducts([product], req.userId);

    return res.status(200).json({
      success: true,
      product: enriched,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/products/:id (Private)
 * Deletes an owned product and cascades to its repairs, condition records, and saved decisions.
 */
async function deleteProduct(req, res, next) {
  try {
    const product = await findOwnedProductOrFail(req.params.id, req.userId, res);
    if (!product) return undefined;

    const transaction = await runMongoTransaction(async (session) => {
      await Repair.deleteMany(
        { productId: product._id, ownerId: req.userId },
        { session }
      );
      await ConditionHistory.deleteMany(
        { productId: product._id, ownerId: req.userId },
        { session }
      );
      await DecisionRecord.deleteMany(
        { productId: product._id, ownerId: req.userId },
        { session }
      );
      await Product.deleteOne(
        { _id: product._id, ownerId: req.userId },
        { session }
      );
    });
    if (!transaction.supported) {
      return res.status(503).json({
        success: false,
        message: 'Product deletion requires MongoDB transaction support.',
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Product and linked records deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  enrichProducts,
};
