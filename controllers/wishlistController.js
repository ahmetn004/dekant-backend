const User = require('../models/User');
const Product = require('../models/Product');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');

async function populatedWishlist(userId) {
  const user = await User.findById(userId).populate({
    path: 'wishlist',
    match: { isActive: true },
    select: '-__v'
  });
  return user.wishlist;
}

exports.getWishlist = catchAsync(async (req, res) => {
  res.json({ success: true, data: await populatedWishlist(req.user._id) });
});

exports.addToWishlist = catchAsync(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.productId, isActive: true });
  if (!product) throw new AppError('Product not found', 404);
  await User.updateOne(
    { _id: req.user._id },
    { $addToSet: { wishlist: product._id } }
  );
  res.json({ success: true, data: await populatedWishlist(req.user._id) });
});

exports.removeFromWishlist = catchAsync(async (req, res) => {
  await User.updateOne(
    { _id: req.user._id },
    { $pull: { wishlist: req.params.productId } }
  );
  res.json({ success: true, data: await populatedWishlist(req.user._id) });
});
