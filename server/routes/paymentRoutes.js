const express = require('express');
const { createPayment, verifyPayment, markPaymentFailed } = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('customer'));

router.post('/create', createPayment);
router.post('/verify', verifyPayment);
router.post('/failed', markPaymentFailed);

module.exports = router;
