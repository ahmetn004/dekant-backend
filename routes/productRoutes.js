const router = require('express').Router();
const { param, body, query } = require('express-validator');
const objectId = require('../utils/objectId');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const upload = require('../middleware/upload');
const publicCache = require('../middleware/publicCache');
const c = require('../controllers/productController');

const validImage = (value) => {
  if (typeof value !== 'string' || /\s/.test(value) || value.includes('..') || value.includes('\\') || value.startsWith('//')) return false;
  if (value.startsWith('/perfumes/')) return /^\/perfumes\/[^/]+\.(jpg|jpeg|png|webp)$/i.test(value);
  if (!/^https:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname;
  } catch {
    return false;
  }
};
const productBody = [
  body('name').optional().isString().trim().isLength({ min: 1, max: 150 }),
  body('brand').optional().isString().trim().isLength({ min: 1, max: 100 }),
  body('slug').optional().isString().trim().isLength({ max: 180 }),
  body('description').optional().isString().trim().isLength({ max: 5000 }),
  body('gender').optional().isIn(['muski', 'zenski', 'unisex']),
  body('concentration').optional().isIn(['EDP', 'EDT', 'Parfem', 'EDC', 'Ostalo']),
  body('houseType').optional().isIn(['niche', 'dizajnerski', 'arapski']),
  body('scentFamily').optional().isIn(['Topli', 'Svježi', 'Cvjetni', 'Voćni', 'Drvenasti']),
  body('accentColor').optional().matches(/^#[0-9a-f]{6}$/i),
  body('liquidColor').optional().matches(/^#[0-9a-f]{6}$/i),
  body('images').optional().isArray({ max: 10 }),
  body('images.*').optional().custom(validImage).withMessage('Images must be HTTPS URLs or valid /perfumes/ relative paths'),
  body('notes').optional().isObject(),
  body('isFeatured').optional().isBoolean(),
  body('isActive').optional().isBoolean(),
  body('variants').optional().isArray({ max: 30 })
];

router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('search').optional().isString().isLength({ max: 50 }),
  query('brand').optional().isString().isLength({ max: 100 }),
  query('gender').optional().isIn(['muski', 'zenski', 'unisex']),
  query('concentration').optional().isIn(['EDP', 'EDT', 'Parfem', 'EDC', 'Ostalo']),
  query('type').optional().isIn(['dekant', 'original']),
  query('minPrice').optional().isFloat({ min: 0 }),
  query('maxPrice').optional().isFloat({ min: 0 }),
  query('featured').optional().isIn(['true', 'false']),
  query('sort').optional().isIn(['name', 'brand', 'price', 'rating', 'createdAt']),
  query('order').optional().isIn(['asc', 'desc'])
], validate, publicCache, c.list);
router.get('/brands', c.brands);
router.get('/:idOrSlug', c.getOne);
router.post('/', auth, admin, body('name').isString().trim().notEmpty(), body('brand').isString().trim().notEmpty(), productBody, validate, c.create);
router.put('/:id', auth, admin, param('id').custom(objectId), productBody, validate, c.update);
router.delete('/:id', auth, admin, param('id').custom(objectId), validate, c.remove);
router.post('/:id/image', auth, admin, param('id').custom(objectId), validate, upload, c.setImage);
router.post('/:id/variants', auth, admin, param('id').custom(objectId),
  body('label').isString().isLength({ min: 1, max: 50 }),
  body('type').isIn(['dekant', 'original']),
  body('volumeMl').isFloat({ min: 1, max: 1000 }),
  body('price').isFloat({ min: 0, max: 1000000 }),
  body('stock').isInt({ min: 0, max: 100000 }),
  body('isActive').optional().isBoolean(), validate, c.upsertVariant);
router.put('/:id/variants/:variantId', auth, admin,
  param('id').custom(objectId), param('variantId').custom(objectId),
  body('label').optional().isString().isLength({ min: 1, max: 50 }),
  body('type').optional().isIn(['dekant', 'original']),
  body('volumeMl').optional().isFloat({ min: 1, max: 1000 }),
  body('price').optional().isFloat({ min: 0, max: 1000000 }),
  body('stock').optional().isInt({ min: 0, max: 100000 }),
  body('isActive').optional().isBoolean(), validate, c.upsertVariant);
router.delete('/:id/variants/:variantId', auth, admin,
  param('id').custom(objectId), param('variantId').custom(objectId), validate, c.deleteVariant);

module.exports = router;
