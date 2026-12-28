const mongoose = require('mongoose');
const SetDiscount = require('../models/SetDiscount');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');

const readAll = (session) => SetDiscount.find().select('-_id').sort({ minItems: 1 }).session(session || null);

exports.list = catchAsync(async (req, res) => {
  res.json({ success: true, data: await readAll() });
});

exports.replace = catchAsync(async (req, res) => {
  const tiers = req.body.tiers.map(({ minItems, percent }) => ({ minItems, percent })).sort((a, b) => a.minItems - b.minItems);
  tiers.forEach((tier, i) => {
    if (!i) return;
    if (tier.minItems === tiers[i - 1].minItems) throw new AppError('Dva praga imaju isti broj parfema.', 400);
    if (tier.percent <= tiers[i - 1].percent) throw new AppError('Za više parfema popust mora biti veći nego za manje.', 400);
  });
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await SetDiscount.deleteMany({}, { session });
      if (tiers.length) await SetDiscount.insertMany(tiers, { session });
    });
  } finally {
    await session.endSession();
  }
  res.json({ success: true, data: await readAll() });
});
