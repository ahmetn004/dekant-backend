const mongoose = require('mongoose');
const Product = require('../models/Product');
const Image = require('../models/Image');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const pick = require('../utils/pick');

const FIELDS = [
  'name', 'brand', 'slug', 'description', 'gender', 'concentration', 'houseType', 'scentFamily',
  'accentColor', 'liquidColor', 'images', 'notes', 'isFeatured', 'isActive', 'variants'
];

function slugify(value) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/đ/g, 'dj')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'parfem';
}

// Admin ne unosi slug: pravi se iz naziva, a isti naziv dobija nastavak -2, -3...
async function freeSlug(name) {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; await Product.exists({ slug }); i++) slug = `${base}-${i}`;
  return slug;
}

// Proizvod je već sačuvan, pa neuspjelo brisanje stare slike ne smije oboriti zahtjev.
async function deleteImage(id) {
  if (!id) return;
  try {
    await Image.deleteOne({ _id: id });
  } catch (error) {
    console.error('Old image was not deleted:', String(id), error.name);
  }
}

exports.list = catchAsync(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const filter = { isActive: true };
  for (const field of ['brand', 'gender', 'concentration', 'isFeatured']) {
    if (req.query[field] !== undefined) filter[field] = req.query[field];
  }
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (req.query.search) filter.$text = mongoose.trusted({ $search: String(req.query.search).slice(0, 50) });
  if (req.query.type) filter['variants.type'] = req.query.type;
  if (req.query.minPrice || req.query.maxPrice) {
    const range = {};
    if (req.query.minPrice) range.$gte = Number(req.query.minPrice);
    if (req.query.maxPrice) range.$lte = Number(req.query.maxPrice);
    filter['variants.price'] = mongoose.trusted(range);
  }
  const sortFields = { name: 'name', brand: 'brand', price: 'variants.price', rating: 'ratingAverage', createdAt: 'createdAt' };
  let sort = { createdAt: -1 };
  if (req.query.sort && sortFields[req.query.sort]) sort = { [sortFields[req.query.sort]]: req.query.order === 'asc' ? 1 : -1 };
  const [items, total] = await Promise.all([
    Product.find(filter).select('-__v').sort(sort).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter)
  ]);
  res.json({ success: true, data: items, total, page, pages: Math.ceil(total / limit) });
});

exports.listAll = catchAsync(async (req, res) => {
  const items = await Product.find().select('-__v').sort({ createdAt: -1 });
  res.json({ success: true, data: items });
});

exports.brands = catchAsync(async (req, res) => {
  const brands = await Product.distinct('brand', { isActive: true });
  res.json({ success: true, data: brands.sort() });
});

exports.getOne = catchAsync(async (req, res) => {
  let product;
  if (mongoose.isValidObjectId(req.params.idOrSlug)) product = await Product.findOne({ _id: req.params.idOrSlug, isActive: true });
  if (!product) product = await Product.findOne({ slug: req.params.idOrSlug, isActive: true });
  if (!product) throw new AppError('Product not found', 404);
  res.json({ success: true, data: product });
});

exports.create = catchAsync(async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (!data.slug) data.slug = await freeSlug(data.name);
  const product = await Product.create(data);
  res.status(201).json({ success: true, data: product });
});

exports.update = catchAsync(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found', 404);
  Object.assign(product, pick(req.body, FIELDS));
  await product.save();
  res.json({ success: true, data: product });
});

exports.remove = catchAsync(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError('Product not found', 404);
  await deleteImage(product.image);
  res.json({ success: true, data: { message: 'Product deleted' } });
});

exports.setImage = catchAsync(async (req, res) => {
  if (!await Product.exists({ _id: req.params.id })) throw new AppError('Product not found', 404);
  const image = await Image.create(req.image);
  let previous;
  try {
    // Vraća stanje prije izmjene, pa je ID stare slike tačan i kod istovremenih zamjena.
    previous = await Product.findByIdAndUpdate(req.params.id, { $set: { image: image._id } }, { returnDocument: 'before' });
    if (!previous) throw new AppError('Product not found', 404);
  } catch (error) {
    await deleteImage(image._id);
    throw error;
  }
  await deleteImage(previous.image);
  res.json({ success: true, data: await Product.findById(req.params.id).select('-__v') });
});

exports.upsertVariant = catchAsync(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found', 404);
  const data = pick(req.body, ['label', 'type', 'volumeMl', 'price', 'stock', 'isActive']);
  if (req.params.variantId) {
    const variant = product.variants.id(req.params.variantId);
    if (!variant) throw new AppError('Variant not found', 404);
    Object.assign(variant, data);
  } else {
    product.variants.push(data);
  }
  await product.save();
  res.json({ success: true, data: product });
});

exports.deleteVariant = catchAsync(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found', 404);
  const variant = product.variants.id(req.params.variantId);
  if (!variant) throw new AppError('Variant not found', 404);
  variant.deleteOne();
  await product.save();
  res.json({ success: true, data: product });
});
