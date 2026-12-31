const AppError = require('../utils/appError');

function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Route not found' });
}

function errorHandler(err, req, res, next) {
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: 'A record with that value already exists' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: 'Validation failed' });
  }
  if (err.name === 'StrictModeError') {
    return res.status(400).json({ success: false, message: 'Invalid field in request' });
  }
  if (err.isOperational) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }
  // Greške čitanja zahtjeva: neispravan JSON, preveliko tijelo, neispravno kodirana adresa
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ success: false, message: 'Invalid request' });
  }
  console.error('Unhandled application error:', err.name || 'Error');
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : 'Internal server error'
  });
}

module.exports = { notFound, errorHandler };
