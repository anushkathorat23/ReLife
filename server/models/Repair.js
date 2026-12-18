const mongoose = require('mongoose');
const { REPAIR_STATUSES } = require('../utils/constants');

const repairSchema = new mongoose.Schema(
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
    issueDescription: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      maxlength: [300, 'Issue description cannot exceed 300 characters'],
    },
    repairDate: {
      type: Date,
      required: [true, 'Repair date is required'],
    },
    repairCost: {
      type: Number,
      required: [true, 'Repair cost is required'],
      min: [0, 'Repair cost must be 0 or higher'],
    },
    serviceCenter: {
      type: String,
      trim: true,
      default: '',
    },
    partsReplaced: {
      type: String,
      trim: true,
      default: '',
    },
    repairStatus: {
      type: String,
      required: [true, 'Repair status is required'],
      enum: {
        values: REPAIR_STATUSES,
        message: 'Invalid repair status',
      },
      default: 'Pending',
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

module.exports = mongoose.model('Repair', repairSchema);
