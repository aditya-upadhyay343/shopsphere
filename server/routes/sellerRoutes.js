const express = require('express');
const {
  getMyProfile,
  updateMyProfile,
  getDashboardStats,
  getStorefront,
} = require('../controllers/sellerController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/:idOrSlug/storefront', getStorefront);

router.get('/me', protect, authorize('seller'), getMyProfile);
router.put('/me', protect, authorize('seller'), upload.single('logo'), updateMyProfile);
router.get('/dashboard', protect, authorize('seller'), getDashboardStats);

module.exports = router;
