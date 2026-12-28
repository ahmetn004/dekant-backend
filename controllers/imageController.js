const Image = require('../models/Image');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');

exports.getOne = catchAsync(async (req, res) => {
  const image = await Image.findById(req.params.id);
  if (!image) throw new AppError('Image not found', 404);
  res.set({
    'Content-Type': image.contentType,
    'Content-Length': String(image.data.length),
    // Zamijenjena slika dobija novi ID, pa se ova adresa nikad ne mijenja.
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(image.data);
});
