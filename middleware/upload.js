const multer = require('multer');
const AppError = require('../utils/appError');
const detectImageType = require('../utils/imageType');
const { MAX_IMAGE_BYTES } = require('../models/Image');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 0, parts: 1 }
}).single('image');

// Uvijek ide poslije auth i admin, da se fajl neprijavljenog korisnika uopšte ne čita.
module.exports = (req, res, next) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return next(err.code === 'LIMIT_FILE_SIZE'
        ? new AppError('Slika može imati najviše 2 MB.', 413)
        : new AppError('Pošalji jednu sliku u polju "image".', 400));
    }
    if (err) return next(new AppError('Slika nije ispravno poslana.', 400));
    if (!req.file) return next(new AppError('Slika nije poslana.', 400));
    const contentType = detectImageType(req.file.buffer);
    if (!contentType) return next(new AppError('Dozvoljene su samo JPEG, PNG i WebP slike.', 415));
    req.image = { data: req.file.buffer, contentType, size: req.file.size };
    next();
  });
};
