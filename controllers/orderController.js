const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const pick = require('../utils/pick');

exports.create = catchAsync(async (req, res) => {
  const { items, shippingAddress, paymentMethod, note } = req.body;
  const session = await mongoose.startSession();
  let order;
  try {
    await session.withTransaction(async () => {
      if (!Array.isArray(items) || items.length < 1 || items.length > 20) {
        throw new AppError('An order must contain 1 to 20 items', 400);
      }
      const computedItems = [];
      let itemsPrice = 0;
      for (const input of items) {
        if (!mongoose.isValidObjectId(input.product) || !mongoose.isValidObjectId(input.variantId)) {
          throw new AppError('Invalid product or variant identifier', 400);
        }
        if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 10) {
          throw new AppError('Quantity must be an integer from 1 to 10', 400);
        }
        const product = await Product.findOne({ _id: input.product, isActive: true }).session(session);
        if (!product) throw new AppError('Product not found', 404);
        const variant = product.variants.id(input.variantId);
        if (!variant || !variant.isActive) throw new AppError('Product variant not found', 404);

        // Conditional stock update prevents overselling even under concurrent requests.
        const updated = await Product.updateOne(
          {
            _id: product._id,
            variants: {
              $elemMatch: {
                _id: variant._id,
                isActive: true,
                stock: { $gte: input.quantity }
              }
            }
          },
          { $inc: { 'variants.$[variant].stock': -input.quantity } },
          { arrayFilters: [{ 'variant._id': variant._id }], session }
        );
        if (updated.modifiedCount !== 1) throw new AppError('Insufficient stock', 409);

        const linePrice = variant.price * input.quantity;
        itemsPrice += linePrice;
        computedItems.push({
          product: product._id,
          variantId: variant._id,
          name: product.name,
          label: variant.label,
          type: variant.type,
          volumeMl: variant.volumeMl,
          price: variant.price,
          quantity: input.quantity
        });
      }
      const shippingPrice = itemsPrice >= 10000 ? 0 : 500;
      order = await Order.create([{
        user: req.user._id,
        items: computedItems,
        shippingAddress: pick(shippingAddress, ['fullName', 'phone', 'street', 'city', 'postalCode', 'country']),
        paymentMethod,
        itemsPrice,
        shippingPrice,
        totalPrice: itemsPrice + shippingPrice,
        status: 'na cekanju',
        note: note || ''
      }], { session });
      order = order[0];
    });
  } finally {
    await session.endSession();
  }
  res.status(201).json({ success: true, data: order });
});

exports.myOrders = catchAsync(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: orders });
});

exports.getOne = catchAsync(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  if (req.user.role !== 'admin' && order.user.toString() !== req.user._id.toString()) {
    throw new AppError('Order not found', 404);
  }
  res.json({ success: true, data: order });
});

exports.listAll = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const orders = await Order.find(filter).populate('user', 'name email').sort({ createdAt: -1 });
  res.json({ success: true, data: orders });
});

exports.updateStatus = catchAsync(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  const allowed = {
    'na cekanju': ['potvrdjeno', 'otkazano'],
    potvrdjeno: ['poslato', 'otkazano'],
    poslato: ['isporuceno', 'otkazano'],
    isporuceno: [],
    otkazano: []
  };
  if (!allowed[order.status].includes(req.body.status)) throw new AppError('Invalid status transition', 400);
  order.status = req.body.status;
  if (req.body.status === 'otkazano') {
    for (const item of order.items) {
      await Product.updateOne(
        { _id: item.product, 'variants._id': item.variantId },
        { $inc: { 'variants.$[variant].stock': item.quantity } },
        { arrayFilters: [{ 'variant._id': item.variantId }] }
      );
    }
  }
  await order.save();
  res.json({ success: true, data: order });
});
