const router = require('express').Router();
const { param, body } = require('express-validator');
const objectId = require('../utils/objectId');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const { reviewLimiter } = require('../middleware/rateLimiters');
const c = require('../controllers/reviewController');

router.get('/products/:id/reviews', param('id').custom(objectId), validate, c.list);
router.post('/products/:id/reviews', reviewLimiter, auth,
  param('id').custom(objectId),
  body('rating').isInt({ min: 1, max: 5 }),
  body('comment').isString().trim().isLength({ min: 1, max: 1000 }), validate, c.create);
router.delete('/reviews/:id', auth, param('id').custom(objectId), validate, c.remove);

module.exports = router;
