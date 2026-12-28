const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const addressSchema = new mongoose.Schema({
  street: { type: String, trim: true, maxlength: 200, default: '' },
  city: { type: String, trim: true, maxlength: 100, default: '' },
  postalCode: { type: String, trim: true, maxlength: 20, default: '' },
  country: { type: String, trim: true, maxlength: 100, default: '' }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: {
    type: String, required: true, unique: true, lowercase: true, trim: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },
  password: { type: String, required: true, select: false, minlength: 10, maxlength: 128 },
  role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
  phone: { type: String, trim: true, maxlength: 30, default: '' },
  address: { type: addressSchema, default: () => ({}) },
  wishlist: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }], default: [] },
  isActive: { type: Boolean, default: true },
  failedLoginAttempts: { type: Number, default: 0, min: 0, max: 100 },
  lockUntil: { type: Date, default: null },
  passwordChangedAt: { type: Date, default: null }
}, { timestamps: true, strict: 'throw' });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  // Na cijelu sekundu, kao iat u tokenu: inače bi token izdat odmah poslije promjene bio odbijen
  if (!this.isNew) this.passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
