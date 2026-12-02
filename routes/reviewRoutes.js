const router = require('express').Router();
const { param, body } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const c = require('../controllers/reviewController');

const objectId = (value) => /^[a-f\d]{24}$/i.test(value);

router.get('/products/:id/reviews', param('id').custom(objectId), validate, c.list);
router.post('/products/:id/reviews', auth,
  param('id').custom(objectId),
  body('rating').isInt({ min: 1, max: 5 }),
  body('comment').isString().trim().isLength({ min: 1, max: 1000 }), validate, c.create);
router.delete('/reviews/:id', auth, param('id').custom(objectId), validate, c.remove);

module.exports = router;
