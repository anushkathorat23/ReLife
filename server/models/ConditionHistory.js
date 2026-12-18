const mongoose = require('mongoose');
const { PRODUCT_CONDITIONS } = require('../utils/constants');

const conditionHistorySchema = new mongoose.Schema(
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
    condition: {
      type: String,
      required: [true, 'Condition is required'],
      enum: {
        values: PRODUCT_CONDITIONS,
        message: 'Invalid product condition',
      },
    },
    updatedDate: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('ConditionHistory', conditionHistorySchema);
