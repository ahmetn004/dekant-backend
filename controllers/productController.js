const mongoose = require('mongoose');
const Product = require('../models/Product');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const pick = require('../utils/pick');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

exports.list = catchAsync(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const filter = { isActive: true };
  for (const field of ['brand', 'gender', 'concentration', 'isFeatured']) {
    if (req.query[field] !== undefined) filter[field] = req.query[field];
  }
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (req.query.search) {
    const term = escapeRegex(String(req.query.search).slice(0, 50));
    filter.$text = { $search: term };
  }
  if (req.query.type) filter['variants.type'] = req.query.type;
  if (req.query.minPrice || req.query.maxPrice) {
    filter['variants.price'] = {};
    if (req.query.minPrice) filter['variants.price'].$gte = Number(req.query.minPrice);
    if (req.query.maxPrice) filter['variants.price'].$lte = Number(req.query.maxPrice);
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
  const data = pick(req.body, ['name', 'brand', 'slug', 'description', 'gender', 'concentration', 'images', 'notes', 'isFeatured', 'isActive', 'variants']);
  if (!data.slug) data.slug = data.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const product = await Product.create(data);
  res.status(201).json({ success: true, data: product });
});

exports.update = catchAsync(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found', 404);
  Object.assign(product, pick(req.body, ['name', 'brand', 'slug', 'description', 'gender', 'concentration', 'images', 'notes', 'isFeatured', 'isActive', 'variants']));
  await product.save();
  res.json({ success: true, data: product });
});

exports.remove = catchAsync(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError('Product not found', 404);
  res.json({ success: true, data: { message: 'Product deleted' } });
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
