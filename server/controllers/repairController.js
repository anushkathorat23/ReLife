const mongoose = require('mongoose');
const Product = require('../models/Product');
const Repair = require('../models/Repair');
const { REPAIR_STATUSES } = require('../utils/constants');
const { getRequestBody, isNotFutureDate } = require('../utils/validators');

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

function formatRepair(repairDoc) {
  const doc = typeof repairDoc.toObject === 'function' ? repairDoc.toObject() : repairDoc;
  return {
    id: doc._id.toString(),
    ownerId: doc.ownerId.toString(),
    productId: doc.productId.toString(),
    issueDescription: doc.issueDescription,
    repairDate: doc.repairDate,
    repairCost: doc.repairCost,
    serviceCenter: doc.serviceCenter || '',
    partsReplaced: doc.partsReplaced || '',
    repairStatus: doc.repairStatus,
    notes: doc.notes || '',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * Validates and extracts whitelisted Repair fields.
 * Never reads ownerId or productId from request input.
 */
function validateAndSanitizeRepair(body, existingRepair = null) {
  const isUpdate = Boolean(existingRepair);
  const errors = [];
  const data = {};

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'issueDescription')) {
    const issueDescription =
      typeof body.issueDescription === 'string' ? body.issueDescription.trim() : '';
    if (!issueDescription) {
      errors.push('Issue description is required.');
    } else if (issueDescription.length > 300) {
      errors.push('Issue description cannot exceed 300 characters.');
    } else {
      data.issueDescription = issueDescription;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'repairDate')) {
    const parsedDate = parseDateInput(body.repairDate);
    if (parsedDate === null || parsedDate === undefined) {
      errors.push('Please provide a valid repair date.');
    } else if (!isNotFutureDate(parsedDate)) {
      errors.push('Repair date cannot be in the future.');
    } else {
      data.repairDate = parsedDate;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'repairCost')) {
    const cost = parseNumericInput(body.repairCost);
    if (!Number.isFinite(cost) || cost < 0) {
      errors.push('Repair cost must be 0 or higher.');
    } else {
      data.repairCost = cost;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'repairStatus')) {
    const repairStatus =
      typeof body.repairStatus === 'string' ? body.repairStatus.trim() : '';
    if (!REPAIR_STATUSES.includes(repairStatus)) {
      errors.push('Repair status must be Pending, In Progress, or Completed.');
    } else {
      data.repairStatus = repairStatus;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'serviceCenter')) {
    if (
      body.serviceCenter !== undefined &&
      body.serviceCenter !== null &&
      typeof body.serviceCenter !== 'string'
    ) {
      errors.push('Service center must be text.');
    } else {
      data.serviceCenter =
        typeof body.serviceCenter === 'string' ? body.serviceCenter.trim() : '';
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'partsReplaced')) {
    if (
      body.partsReplaced !== undefined &&
      body.partsReplaced !== null &&
      typeof body.partsReplaced !== 'string'
    ) {
      errors.push('Parts replaced must be text.');
    } else {
      data.partsReplaced =
        typeof body.partsReplaced === 'string' ? body.partsReplaced.trim() : '';
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'notes')) {
    if (body.notes !== undefined && body.notes !== null && typeof body.notes !== 'string') {
      errors.push('Notes must be text.');
    } else {
      data.notes = typeof body.notes === 'string' ? body.notes.trim() : '';
    }
  }

  return { errors, data };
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

async function findOwnedRepairOrFail(repairId, userId, res) {
  if (!mongoose.Types.ObjectId.isValid(repairId)) {
    res.status(400).json({
      success: false,
      message: 'Invalid repair identifier.',
      errors: [],
    });
    return null;
  }

  const repair = await Repair.findOne({ _id: repairId, ownerId: userId });
  if (!repair) {
    res.status(404).json({
      success: false,
      message: 'Repair record not found.',
      errors: [],
    });
    return null;
  }

  return repair;
}

/**
 * GET /api/products/:id/repairs (Private)
 * Returns repairs for an owned product along with Completed vs Pending/In Progress totals.
 */
async function getProductRepairs(req, res, next) {
  try {
    const product = await findOwnedProductOrFail(req.params.id, req.userId, res);
    if (!product) return undefined;

    const sortDir = req.query.order === 'asc' ? 1 : -1;
    const repairDocs = await Repair.find({
      ownerId: req.userId,
      productId: product._id,
    })
      .sort({ repairDate: sortDir, createdAt: sortDir })
      .lean();

    const repairs = repairDocs.map(formatRepair);

    const totalCompletedCost = repairs
      .filter((r) => r.repairStatus === 'Completed')
      .reduce((sum, r) => sum + Number(r.repairCost || 0), 0);

    const pendingCost = repairs
      .filter((r) => r.repairStatus === 'Pending' || r.repairStatus === 'In Progress')
      .reduce((sum, r) => sum + Number(r.repairCost || 0), 0);

    return res.status(200).json({
      success: true,
      repairs,
      totalCompletedCost,
      pendingCost,
      count: repairs.length,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/products/:id/repairs (Private)
 * Creates a repair linked to an owned product using ownerId from req.userId.
 */
async function createRepair(req, res, next) {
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

    const { errors, data } = validateAndSanitizeRepair(body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const repair = await Repair.create({
      ...data,
      ownerId: req.userId,
      productId: product._id,
    });

    return res.status(201).json({
      success: true,
      repair: formatRepair(repair),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/repairs/:id (Private)
 * Updates an owned repair record after validating fields.
 */
async function updateRepair(req, res, next) {
  try {
    const repair = await findOwnedRepairOrFail(req.params.id, req.userId, res);
    if (!repair) return undefined;

    const body = getRequestBody(req.body);
    if (!body) {
      return res.status(400).json({
        success: false,
        message: 'A JSON object is required.',
        errors: ['Request body must be a JSON object.'],
      });
    }

    const { errors, data } = validateAndSanitizeRepair(body, repair);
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
        message: 'No valid repair fields were provided to update.',
        errors: [],
      });
    }

    Object.assign(repair, data);
    await repair.save();

    return res.status(200).json({
      success: true,
      repair: formatRepair(repair),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/repairs/:id (Private)
 * Deletes an owned repair record.
 */
async function deleteRepair(req, res, next) {
  try {
    const repair = await findOwnedRepairOrFail(req.params.id, req.userId, res);
    if (!repair) return undefined;

    await Repair.deleteOne({ _id: repair._id, ownerId: req.userId });

    return res.status(200).json({
      success: true,
      message: 'Repair record deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProductRepairs,
  createRepair,
  updateRepair,
  deleteRepair,
};

