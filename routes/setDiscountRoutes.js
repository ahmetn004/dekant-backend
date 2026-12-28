const router = require('express').Router();
const c = require('../controllers/setDiscountController');

router.get('/', c.list);

module.exports = router;
