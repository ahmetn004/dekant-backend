const bcrypt = require('bcryptjs');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { signAccessToken, createRefreshTokenValue, hashToken } = require('../utils/tokens');
const { validatePassword } = require('../utils/password');

const DUMMY_HASH = '$2b$12$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS) * 24 * 60 * 60 * 1000
  };
}

// cookie-parser od vrijednosti „j:{...}” napravi objekat, a ovdje se prima samo tekst.
function readRefreshCookie(req) {
  const value = req.cookies.refreshToken;
  return typeof value === 'string' ? value : '';
}

async function issueRefreshToken(user, req) {
  const value = createRefreshTokenValue();
  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(value),
    expiresAt: new Date(Date.now() + Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS) * 864e5),
    createdByIp: req.ip || '',
    userAgent: (req.get('user-agent') || '').slice(0, 500)
  });
  return value;
}

exports.register = catchAsync(async (req, res) => {
  const { name, email, password, phone, address } = req.body;
  const policyError = validatePassword(password);
  if (policyError) throw new AppError(policyError, 400);
  const exists = await User.exists({ email: email.toLowerCase() });
  if (exists) return res.status(200).json({ success: true, data: { message: 'If the registration is valid, the account will be created' } });
  const user = await User.create({ name, email, password, phone, address, role: 'user', isActive: true });
  res.status(201).json({ success: true, data: { id: user._id, name: user.name, email: user.email } });
});

exports.login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw new AppError('Invalid email or password', 401);
  }
  if (user.lockUntil && user.lockUntil > new Date()) throw new AppError('Invalid email or password', 401);
  if (!user.isActive) throw new AppError('Invalid email or password', 401);
  const valid = await user.comparePassword(password);
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    user.failedLoginAttempts = attempts;
    if (attempts >= 5) user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();
    throw new AppError('Invalid email or password', 401);
  }
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();
  const refresh = await issueRefreshToken(user, req);
  res.cookie('refreshToken', refresh, refreshCookieOptions());
  res.json({ success: true, data: { accessToken: signAccessToken(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } } });
});

exports.refresh = catchAsync(async (req, res) => {
  const oldValue = readRefreshCookie(req);
  if (!oldValue) throw new AppError('Authentication required', 401);
  const oldHash = hashToken(oldValue);
  const oldToken = await RefreshToken.findOne({ tokenHash: oldHash });
  if (!oldToken) throw new AppError('Authentication required', 401);
  if (oldToken.revokedAt) {
    await RefreshToken.updateMany({ user: oldToken.user, revokedAt: null }, { $set: { revokedAt: new Date() } });
    res.clearCookie('refreshToken', refreshCookieOptions());
    throw new AppError('Authentication required', 401);
  }
  if (oldToken.expiresAt <= new Date()) throw new AppError('Authentication required', 401);
  const user = await User.findById(oldToken.user);
  if (!user || !user.isActive) throw new AppError('Authentication required', 401);
  const newValue = createRefreshTokenValue();
  const newHash = hashToken(newValue);
  const expiresAt = new Date(Date.now() + Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS) * 864e5);
  await RefreshToken.create({ user: user._id, tokenHash: newHash, expiresAt, createdByIp: req.ip || '', userAgent: (req.get('user-agent') || '').slice(0, 500) });
  oldToken.revokedAt = new Date();
  oldToken.replacedByTokenHash = newHash;
  await oldToken.save();
  res.cookie('refreshToken', newValue, refreshCookieOptions());
  res.json({ success: true, data: { accessToken: signAccessToken(user) } });
});

exports.logout = catchAsync(async (req, res) => {
  const value = readRefreshCookie(req);
  if (value) await RefreshToken.updateOne({ tokenHash: hashToken(value), revokedAt: null }, { $set: { revokedAt: new Date() } });
  res.clearCookie('refreshToken', refreshCookieOptions());
  res.json({ success: true, data: { message: 'Logged out' } });
});

exports.logoutAll = catchAsync(async (req, res) => {
  await RefreshToken.updateMany({ user: req.user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  res.clearCookie('refreshToken', refreshCookieOptions());
  res.json({ success: true, data: { message: 'All sessions logged out' } });
});

exports.me = catchAsync(async (req, res) => {
  res.json({ success: true, data: req.user });
});

exports.updateMe = catchAsync(async (req, res) => {
  const allowed = {};
  for (const key of ['name', 'phone', 'address']) if (req.body[key] !== undefined) allowed[key] = req.body[key];
  Object.assign(req.user, allowed);
  await req.user.save();
  res.json({ success: true, data: req.user });
});

exports.changePassword = catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!await user.comparePassword(req.body.currentPassword)) throw new AppError('Current password is incorrect', 400);
  const policyError = validatePassword(req.body.newPassword);
  if (policyError) throw new AppError(policyError, 400);
  user.password = req.body.newPassword;
  await user.save();
  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  res.clearCookie('refreshToken', refreshCookieOptions());
  res.json({ success: true, data: { message: 'Password changed' } });
});
