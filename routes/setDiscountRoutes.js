const router = require('express').Router();
const publicCache = require('../middleware/publicCache');
const c = require('../controllers/setDiscountController');

router.get('/', publicCache, c.list);

module.exports = router;
