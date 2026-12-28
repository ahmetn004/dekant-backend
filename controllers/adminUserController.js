const mongoose = require('mongoose');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

exports.list = catchAsync(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};
  if (req.query.search) {
    const term = escapeRegex(String(req.query.search).slice(0, 100));
    filter.$or = [
      { name: mongoose.trusted({ $regex: term, $options: 'i' }) },
      { email: mongoose.trusted({ $regex: term, $options: 'i' }) }
    ];
  }
  const [items, total] = await Promise.all([
    User.find(filter).select('-password -__v').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter)
  ]);
  res.json({ success: true, data: items, total, page, pages: Math.ceil(total / limit) });
});

exports.updateRole = catchAsync(async (req, res) => {
  if (req.params.id === req.user._id.toString()) throw new AppError('You cannot change your own role', 403);
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  user.role = req.body.role;
  await user.save();
  res.json({ success: true, data: await User.findById(user._id).select('-password -__v') });
});

exports.updateActive = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  const isActive = req.body.isActive === true || req.body.isActive === 'true';
  user.isActive = isActive;
  await user.save();
  if (!isActive) {
    await RefreshToken.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }
  res.json({ success: true, data: await User.findById(user._id).select('-password -__v') });
});
