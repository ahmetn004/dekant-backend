const router = require('express').Router();
const { param, body, query } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { orderLimiter } = require('../middleware/rateLimiters');
const c = require('../controllers/orderController');

const objectId = (value) => /^[a-f\d]{24}$/i.test(value);
const addressRules = [
  body('shippingAddress.fullName').isString().trim().isLength({ min: 2, max: 100 }),
  body('shippingAddress.phone').isString().trim().isLength({ min: 5, max: 30 }),
  body('shippingAddress.street').isString().trim().isLength({ min: 3, max: 200 }),
  body('shippingAddress.city').isString().trim().isLength({ min: 2, max: 100 }),
  body('shippingAddress.postalCode').isString().trim().isLength({ min: 2, max: 20 }),
  body('shippingAddress.country').isString().trim().isLength({ min: 2, max: 100 })
];

router.post('/', orderLimiter, auth,
  body('items').isArray({ max: 20 }),
  body('items.*.product').custom(objectId),
  body('items.*.variantId').custom(objectId),
  body('items.*.quantity').isInt({ min: 1, max: 10 }),
  body('sets').optional().isArray({ max: 5 }),
  body('sets.*').isArray({ min: 2, max: 10 }),
  body('sets.*.*.product').custom(objectId),
  body('sets.*.*.variantId').custom(objectId),
  body('paymentMethod').equals('pouzecem').withMessage('Plaćanje je moguće samo pouzećem.'),
  body('note').optional().isString().isLength({ max: 1000 }),
  ...addressRules, validate, c.create);
router.get('/my', auth, c.myOrders);
router.get('/:id', auth, param('id').custom(objectId), validate, c.getOne);
router.get('/', auth, admin,
  query('status').optional().isIn(['na cekanju', 'potvrdjeno', 'poslato', 'isporuceno', 'otkazano']),
  validate, c.listAll);
router.put('/:id/status', auth, admin,
  param('id').custom(objectId),
  body('status').isIn(['na cekanju', 'potvrdjeno', 'poslato', 'isporuceno', 'otkazano']),
  validate, c.updateStatus);

router.put('/:id/payment', auth, admin,
  param('id').custom(objectId), body('isPaid').isBoolean({ strict: true }),
  validate, c.updatePayment);

module.exports = router;
