const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const c = require('../controllers/adminStatsController');
const products = require('../controllers/productController');
const setDiscounts = require('../controllers/setDiscountController');

router.get('/stats', auth, admin, c.stats);
router.get('/products', auth, admin, products.listAll);
router.put('/set-discounts', auth, admin,
  body('tiers').isArray({ max: 5 }),
  body('tiers.*.minItems').isInt({ min: 2, max: 10 }).toInt(),
  body('tiers.*.percent').isInt({ min: 1, max: 90 }).toInt(),
  validate, setDiscounts.replace);

module.exports = router;
