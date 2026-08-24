const express = require('express');
const {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { validateReviewBody } = require('../utils/validators');

const router = express.Router();

router.get('/product/:productId', getProductReviews);
router.post('/product/:productId', protect, authorize('customer'), validate(validateReviewBody), createReview);
router.put('/:id', protect, authorize('customer'), updateReview);
router.delete('/:id', protect, authorize('customer', 'admin'), deleteReview);

module.exports = router;
