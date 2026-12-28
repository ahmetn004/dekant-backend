const mongoose = require('mongoose');

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Slike su u svojoj kolekciji. Proizvod čuva samo ID, pa liste proizvoda ostaju male.
const imageSchema = new mongoose.Schema({
  data: { type: Buffer, required: true },
  contentType: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'], required: true },
  size: { type: Number, required: true, min: 1, max: MAX_IMAGE_BYTES }
}, { timestamps: { createdAt: true, updatedAt: false }, strict: 'throw', versionKey: false });

module.exports = mongoose.model('Image', imageSchema);
module.exports.MAX_IMAGE_BYTES = MAX_IMAGE_BYTES;
