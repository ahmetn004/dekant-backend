const mongoose = require('mongoose');

const httpsUrl = {
  validator: (value) => /^https:\/\/[^\s]+$/i.test(value),
  message: 'Images must be valid HTTPS URLs'
};

const variantSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true, maxlength: 50 },
  type: { type: String, enum: ['dekant', 'original'], required: true },
  volumeMl: { type: Number, required: true, min: 1, max: 1000 },
  price: { type: Number, required: true, min: 0, max: 1000000 },
  stock: { type: Number, required: true, min: 0, max: 100000, validate: Number.isInteger },
  isActive: { type: Boolean, default: true }
}, { _id: true, strict: 'throw' });

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 150 },
  brand: { type: String, required: true, trim: true, maxlength: 100 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  gender: { type: String, enum: ['muski', 'zenski', 'unisex'], required: true },
  concentration: { type: String, enum: ['EDP', 'EDT', 'Parfem', 'EDC', 'Ostalo'], required: true },
  images: { type: [{ type: String, maxlength: 2048, validate: httpsUrl }], default: [], maxlength: 10 },
  notes: {
    top: { type: [{ type: String, maxlength: 100 }], default: [] },
    heart: { type: [{ type: String, maxlength: 100 }], default: [] },
    base: { type: [{ type: String, maxlength: 100 }], default: [] }
  },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
  ratingCount: { type: Number, default: 0, min: 0 },
  variants: { type: [variantSchema], default: [], validate: (v) => v.length <= 30 }
}, { timestamps: true, strict: 'throw', toJSON: { virtuals: true }, toObject: { virtuals: true } });

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ name: 'text', brand: 'text' });

productSchema.virtual('minPrice').get(function () {
  const active = this.variants.filter((v) => v.isActive);
  return active.length ? Math.min(...active.map((v) => v.price)) : null;
});
productSchema.virtual('inStock').get(function () {
  return this.variants.some((v) => v.isActive && v.stock > 0);
});

module.exports = mongoose.model('Product', productSchema);
