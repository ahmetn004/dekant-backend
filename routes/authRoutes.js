const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const { loginLimiter, registerLimiter, refreshLimiter, passwordLimiter } = require('../middleware/rateLimiters');
const c = require('../controllers/authController');

router.post('/register', registerLimiter,
  body('name').isString().trim().isLength({ min: 2, max: 100 }),
  body('email').isString().bail().isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 10, max: 128 }),
  body('phone').optional().isString().isLength({ max: 30 }),
  body('address').optional().isObject(), validate, c.register);
router.post('/login', loginLimiter,
  body('email').isString().bail().isEmail().normalizeEmail(), body('password').isString().isLength({ min: 1, max: 128 }),
  validate, c.login);
router.post('/refresh', refreshLimiter, c.refresh);
router.post('/logout', c.logout);
router.post('/logout-all', auth, c.logoutAll);
router.get('/me', auth, c.me);
router.put('/me', auth,
  body('name').optional().isString().trim().isLength({ min: 2, max: 100 }),
  body('phone').optional().isString().isLength({ max: 30 }),
  body('address').optional().isObject(), validate, c.updateMe);
router.put('/change-password', passwordLimiter, auth,
  body('currentPassword').isString().isLength({ min: 1, max: 128 }),
  body('newPassword').isString().isLength({ min: 10, max: 128 }), validate, c.changePassword);

module.exports = router;
