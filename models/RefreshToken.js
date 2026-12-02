const mongoose = require('mongoose');

const refreshTokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true, maxlength: 64 },
  expiresAt: { type: Date, required: true },
  createdByIp: { type: String, maxlength: 45, default: '' },
  userAgent: { type: String, maxlength: 500, default: '' },
  revokedAt: { type: Date, default: null },
  replacedByTokenHash: { type: String, maxlength: 64, default: null }
}, { timestamps: true, strict: 'throw' });

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('RefreshToken', refreshTokenSchema);
