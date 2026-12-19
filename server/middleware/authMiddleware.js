const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verifies the Authorization: Bearer <token> header on protected routes.
 * Attaches req.userId and req.user (never trusts ownerId from request body).
 */
async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in.',
        errors: [],
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is missing.',
        errors: [],
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured on the server.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.userId || !/^[a-f\d]{24}$/i.test(decoded.userId)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token.',
        errors: [],
      });
    }

    const user = await User.findById(decoded.userId).select('+tokenVersion');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Session is no longer valid. Please sign in again.',
        errors: [],
      });
    }

    if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion || 0)) {
      return res.status(401).json({
        success: false,
        message: 'Session is no longer valid. Please sign in again.',
        errors: [],
      });
    }

    req.userId = user._id.toString();
    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token.',
        errors: [],
      });
    }
    return next(err);
  }
}

module.exports = { authMiddleware };
