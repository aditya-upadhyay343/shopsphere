const express = require('express');
const {
  getDashboard,
  getUsers,
  setUserStatus,
  getSellers,
  approveSeller,
  rejectSeller,
  suspendSeller,
  updateSellerCommission,
  getAllProducts,
  setProductStatus,
  getAllOrders,
  setReviewStatus,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboard);

router.get('/users', getUsers);
router.put('/users/:id/status', setUserStatus);

router.get('/sellers', getSellers);
router.put('/sellers/:id/approve', approveSeller);
router.put('/sellers/:id/reject', rejectSeller);
router.put('/sellers/:id/suspend', suspendSeller);
router.put('/sellers/:id/commission', updateSellerCommission);

router.get('/products', getAllProducts);
router.put('/products/:id/status', setProductStatus);

router.get('/orders', getAllOrders);

router.put('/reviews/:id/status', setReviewStatus);

module.exports = router;
