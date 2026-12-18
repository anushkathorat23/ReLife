const mongoose = require('mongoose');
const { RECOMMENDATION_LABELS } = require('../utils/constants');

const decisionRecordSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
      index: true,
    },
    estimatedRepairCost: {
      type: Number,
      required: [true, 'Estimated repair cost is required'],
      min: [0, 'Estimated repair cost must be 0 or higher'],
    },
    estimatedReplacementCost: {
      type: Number,
      required: [true, 'Estimated replacement cost is required'],
      validate: {
        validator: (value) => Number.isFinite(value) && value > 0,
        message: 'Estimated replacement cost must be greater than 0',
      },
    },
    decision: {
      type: String,
      required: [true, 'Decision recommendation is required'],
      enum: {
        values: Object.values(RECOMMENDATION_LABELS),
        message: 'Invalid decision recommendation label',
      },
    },
    decisionReason: {
      type: String,
      required: [true, 'Decision reason is required'],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('DecisionRecord', decisionRecordSchema);
