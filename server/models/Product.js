const mongoose = require('mongoose');
const { PRODUCT_CATEGORIES, PRODUCT_CONDITIONS } = require('../utils/constants');
const { isNotFutureDate } = require('../utils/validators');

// Repair totals and warranty status are computed dynamically, never stored on Product.
const productSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
      index: true,
    },
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [100, 'Product name cannot exceed 100 characters'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      maxlength: [80, 'Brand cannot exceed 80 characters'],
    },
    modelNumber: {
      type: String,
      trim: true,
      default: '',
    },
    serialNumber: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: PRODUCT_CATEGORIES,
        message: 'Invalid product category',
      },
    },
    purchaseDate: {
      type: Date,
      required: [true, 'Purchase date is required'],
      validate: {
        validator: isNotFutureDate,
        message: 'Purchase date cannot be in the future',
      },
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price is required'],
      min: [0, 'Purchase price must be 0 or higher'],
    },
    warrantyStart: {
      type: Date,
      default: null,
    },
    warrantyEnd: {
      type: Date,
      default: null,
      validate: {
        validator: function (value) {
          if (!value || !this.warrantyStart) return true;
          return new Date(value).getTime() >= new Date(this.warrantyStart).getTime();
        },
        message: 'Warranty end date must not be before warranty start date',
      },
    },
    condition: {
      type: String,
      required: [true, 'Condition is required'],
      enum: {
        values: PRODUCT_CONDITIONS,
        message: 'Invalid product condition',
      },
      default: 'Good',
    },
    expectedLifespan: {
      type: Number,
      default: null,
      validate: {
        validator: function (value) {
          if (value === null || value === undefined) return true;
          return Number.isFinite(value) && value > 0;
        },
        message: 'Expected lifespan must be greater than 0 years',
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Product', productSchema);
