const { validationResult } = require('express-validator');

module.exports = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const fields = {};
  for (const error of errors.array()) {
    const key = error.path || 'request';
    if (!fields[key]) fields[key] = [];
    fields[key].push(error.msg);
  }
  res.status(400).json({ success: false, message: 'Validation failed', fields });
};
