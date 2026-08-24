const express = require('express');
const {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrderItem,
  requestReturn,
  getSellerOrders,
  updateItemStatusBySeller,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', authorize('customer'), createOrder);
router.get('/my', authorize('customer'), getMyOrders);
router.get('/seller/mine', authorize('seller'), getSellerOrders);
router.get('/:id', getOrderById);
router.put('/:id/items/:itemId/cancel', authorize('customer'), cancelOrderItem);
router.put('/:id/items/:itemId/return', authorize('customer'), requestReturn);
router.put('/:id/items/:itemId/status', authorize('seller'), updateItemStatusBySeller);

module.exports = router;
