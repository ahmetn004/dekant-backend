const Review = require('../models/Review');
const Product = require('../models/Product');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');

exports.list = catchAsync(async (req, res) => {
  const product = await Product.exists({ _id: req.params.id, isActive: true });
  if (!product) throw new AppError('Product not found', 404);
  const reviews = await Review.find({ product: req.params.id }).populate('user', 'name').sort({ createdAt: -1 });
  res.json({ success: true, data: reviews });
});

exports.create = catchAsync(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isActive: true });
  if (!product) throw new AppError('Product not found', 404);
  const review = await Review.create({
    product: product._id,
    user: req.user._id,
    rating: req.body.rating,
    comment: req.body.comment
  });
  res.status(201).json({ success: true, data: review });
});

exports.remove = catchAsync(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError('Review not found', 404);
  if (req.user.role !== 'admin' && review.user.toString() !== req.user._id.toString()) {
    throw new AppError('Review not found', 404);
  }
  await Review.findByIdAndDelete(review._id);
  res.json({ success: true, data: { message: 'Review deleted' } });
});
