const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiters');
const c = require('../controllers/authController');

router.post('/register', authLimiter,
  body('name').isString().trim().isLength({ min: 2, max: 100 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 10, max: 128 }),
  body('phone').optional().isString().isLength({ max: 30 }),
  body('address').optional().isObject(), validate, c.register);
router.post('/login', authLimiter,
  body('email').isEmail().normalizeEmail(), body('password').isString().isLength({ min: 1, max: 128 }),
  validate, c.login);
router.post('/refresh', authLimiter, c.refresh);
router.post('/logout', c.logout);
router.post('/logout-all', auth, c.logoutAll);
router.get('/me', auth, c.me);
router.put('/me', auth,
  body('name').optional().isString().trim().isLength({ min: 2, max: 100 }),
  body('phone').optional().isString().isLength({ max: 30 }),
  body('address').optional().isObject(), validate, c.updateMe);
router.put('/change-password', auth,
  body('currentPassword').isString().isLength({ min: 1, max: 128 }),
  body('newPassword').isString().isLength({ min: 10, max: 128 }), validate, c.changePassword);

module.exports = router;
