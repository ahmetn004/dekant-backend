const User = require('../models/User');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { verifyAccessToken } = require('../utils/tokens');

const auth = catchAsync(async (req, res, next) => {
  const header = req.get('Authorization');
  if (!header?.startsWith('Bearer ')) throw new AppError('Authentication required', 401);
  let payload;
  try {
    payload = verifyAccessToken(header.slice(7));
  } catch {
    throw new AppError('Authentication required', 401);
  }
  const user = await User.findById(payload.sub).select('+password');
  if (!user || !user.isActive) throw new AppError('Authentication required', 401);
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime()) {
    throw new AppError('Authentication required', 401);
  }
  req.user = user;
  next();
});

module.exports = auth;
