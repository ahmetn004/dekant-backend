const AppError = require('../utils/appError');

module.exports = (req, res, next) => {
  if (req.user?.role !== 'admin') return next(new AppError('Forbidden', 403));
  next();
};
