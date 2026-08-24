const express = require('express');
const {
  getActiveCoupons,
  getManagedCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} = require('../controllers/couponController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { validateCouponBody } = require('../utils/validators');

const router = express.Router();

router.get('/', getActiveCoupons);
router.get('/manage', protect, authorize('seller', 'admin'), getManagedCoupons);
router.post('/', protect, authorize('seller', 'admin'), validate(validateCouponBody), createCoupon);
router.put('/:id', protect, authorize('seller', 'admin'), updateCoupon);
router.delete('/:id', protect, authorize('seller', 'admin'), deleteCoupon);

module.exports = router;
