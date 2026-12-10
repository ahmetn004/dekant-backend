const router = require('express').Router();
const { param } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const c = require('../controllers/wishlistController');

const objectId = (value) => /^[a-f\d]{24}$/i.test(value);

router.get('/', auth, c.getWishlist);
router.post('/:productId', auth,
  param('productId').custom(objectId),
  validate, c.addToWishlist);
router.delete('/:productId', auth,
  param('productId').custom(objectId),
  validate, c.removeFromWishlist);

module.exports = router;
