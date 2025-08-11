const { auth } = require('./auth');

// Extends auth middleware to verify admin role
exports.adminAuth = (req, res, next) => {
  auth(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized as admin to access this route',
      });
    }
    next();
  });
};