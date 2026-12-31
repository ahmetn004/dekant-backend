const router = require('express').Router();
const { param } = require('express-validator');
const objectId = require('../utils/objectId');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const c = require('../controllers/wishlistController');

router.get('/', auth, c.getWishlist);
router.post('/:productId', auth,
  param('productId').custom(objectId),
  validate, c.addToWishlist);
router.delete('/:productId', auth,
  param('productId').custom(objectId),
  validate, c.removeFromWishlist);

module.exports = router;
