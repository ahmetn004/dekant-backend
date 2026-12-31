const router = require('express').Router();
const cors = require('cors');
const { param } = require('express-validator');
const objectId = require('../utils/objectId');
const validate = require('../middleware/validate');
const { imageLimiter } = require('../middleware/rateLimiters');
const c = require('../controllers/imageController');

// Slike su javne i učitavaju se sa domene frontenda, i kao <img> i kao teksture u 3D sceni.
router.use(cors({ origin: '*', methods: ['GET'] }), (req, res, next) => {
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
});
router.get('/:id', imageLimiter, param('id').custom(objectId), validate, c.getOne);

module.exports = router;
