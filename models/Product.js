const mongoose = require('mongoose');

function validImage(value) {
  if (typeof value !== 'string' || value.length > 2048 || /\s/.test(value) || value.includes('..') || value.includes('\\') || value.startsWith('//')) return false;
  if (value.startsWith('/perfumes/')) {
    return /^\/perfumes\/[^/]+\.(jpg|jpeg|png|webp)$/i.test(value);
  }
  if (!/^https:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname;
  } catch {
    return false;
  }
}

const imageValidator = {
  validator: validImage,
  message: 'Images must be HTTPS URLs or valid /perfumes/ relative paths'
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
  description: { type: String, default: '', trim: true, maxlength: 5000 },
  gender: { type: String, enum: ['muski', 'zenski', 'unisex'], required: true },
  concentration: { type: String, enum: ['EDP', 'EDT', 'Parfem', 'EDC', 'Ostalo'], required: true },
  houseType: { type: String, enum: ['niche', 'dizajnerski', 'arapski'], default: 'dizajnerski' },
  scentFamily: { type: String, enum: ['Topli', 'Svježi', 'Cvjetni', 'Voćni', 'Drvenasti'], default: 'Topli' },
  accentColor: { type: String, match: /^#[0-9a-f]{6}$/i, default: '#b08a4e' },
  liquidColor: { type: String, match: /^#[0-9a-f]{6}$/i, default: '#b9812f' },
  // Slika iz baze. Polje images ostaje samo zbog proizvoda sa starim URL-om.
  image: { type: mongoose.Schema.Types.ObjectId, ref: 'Image', default: null },
  images: { type: [{ type: String, maxlength: 2048, validate: imageValidator }], default: [], maxlength: 10 },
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

productSchema.index({ name: 'text', brand: 'text' });

productSchema.virtual('imageUrl').get(function () {
  if (this.image) return `/api/images/${this.image}`;
  return this.images?.[0] || null;
});
productSchema.virtual('minPrice').get(function () {
  const active = this.variants.filter((v) => v.isActive);
  return active.length ? Math.min(...active.map((v) => v.price)) : null;
});
productSchema.virtual('inStock').get(function () {
  return this.variants.some((v) => v.isActive && v.stock > 0);
});

module.exports = mongoose.model('Product', productSchema);
