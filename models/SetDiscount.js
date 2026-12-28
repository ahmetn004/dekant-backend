const mongoose = require('mongoose');

// Prag popusta za set: od minItems dekanata u setu važi percent posto.
const setDiscountSchema = new mongoose.Schema({
  minItems: { type: Number, required: true, unique: true, min: 2, max: 10, validate: Number.isInteger },
  percent: { type: Number, required: true, min: 1, max: 90, validate: Number.isInteger }
}, { strict: 'throw', versionKey: false });

module.exports = mongoose.model('SetDiscount', setDiscountSchema);
