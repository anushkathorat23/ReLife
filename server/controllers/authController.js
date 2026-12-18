const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Product = require('../models/Product');
const { isValidEmail } = require('../utils/validators');

const BCRYPT_SALT_ROUNDS = 10;
const JWT_EXPIRES_IN = '7d';

function signToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured on the server.');
  }
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function formatUserResponse(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 * Validates input, rejects duplicate emails, hashes password with bcrypt, and returns JWT.
 */
async function register(req, res, next) {
  try {
    const rawName = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const rawEmail =
      typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body.password === 'string' ? req.body.password : '';

    const errors = [];
    if (rawName.length < 2 || rawName.length > 60) {
      errors.push('Name must be between 2 and 60 characters.');
    }
    if (!isValidEmail(rawEmail)) {
      errors.push('Please provide a valid email address.');
    }
    if (rawPassword.length < 8) {
      errors.push('Password must be at least 8 characters.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const existingUser = await User.findOne({ email: rawEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
        errors: [],
      });
    }

    const hashedPassword = await bcrypt.hash(rawPassword, BCRYPT_SALT_ROUNDS);
    const user = await User.create({
      name: rawName,
      email: rawEmail,
      password: hashedPassword,
    });

    const token = signToken(user._id.toString());

    return res.status(201).json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Verifies email and bcrypt password hash; always returns generic error on failure.
 */
async function login(req, res, next) {
  try {
    const rawEmail =
      typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body.password === 'string' ? req.body.password : '';

    if (!isValidEmail(rawEmail) || rawPassword.length < 8) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
        errors: [],
      });
    }

    const user = await User.findOne({ email: rawEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
        errors: [],
      });
    }

    const isMatch = await bcrypt.compare(rawPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
        errors: [],
      });
    }

    const token = signToken(user._id.toString());

    return res.status(200).json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/profile (Private)
 * Returns the authenticated user's profile and registered product count.
 */
async function getProfile(req, res, next) {
  try {
    const productCount = await Product.countDocuments({ ownerId: req.userId });
    return res.status(200).json({
      success: true,
      user: {
        ...formatUserResponse(req.user),
        productCount,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/auth/profile (Private)
 * Updates display name or changes password after verifying current password.
 */
async function updateProfile(req, res, next) {
  try {
    const { name, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.userId).select('+password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
        errors: [],
      });
    }

    if (name !== undefined) {
      const trimmedName = typeof name === 'string' ? name.trim() : '';
      if (trimmedName.length < 2 || trimmedName.length > 60) {
        return res.status(400).json({
          success: false,
          message: 'Name must be between 2 and 60 characters.',
          errors: ['Name must be between 2 and 60 characters.'],
        });
      }
      user.name = trimmedName;
    }

    if (currentPassword !== undefined || newPassword !== undefined) {
      if (typeof currentPassword !== 'string' || !currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required.',
          errors: ['Current password is required.'],
        });
      }
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 8 characters.',
          errors: ['New password must be at least 8 characters.'],
        });
      }

      const matches = await bcrypt.compare(currentPassword, user.password);
      if (!matches) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect.',
          errors: ['Current password is incorrect.'],
        });
      }

      user.password = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    }

    await user.save();
    const productCount = await Product.countDocuments({ ownerId: req.userId });

    return res.status(200).json({
      success: true,
      user: {
        ...formatUserResponse(user),
        productCount,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
};
