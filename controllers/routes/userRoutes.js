const router = require('express').Router();
const { param, query, body } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const c = require('../controllers/adminUserController');

const objectId = (value) => /^[a-f\d]{24}$/i.test(value);

router.get('/', auth, admin,
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().isString().isLength({ max: 100 }),
  validate, c.list);
router.put('/:id/role', auth, admin,
  param('id').custom(objectId),
  body('role').isIn(['user', 'admin']),
  validate, c.updateRole);
router.put('/:id/active', auth, admin,
  param('id').custom(objectId),
  body('isActive').isBoolean(),
  validate, c.updateActive);

module.exports = router;
