const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Seller = require('../models/Seller');
const Address = require('../models/Address');
const Coupon = require('../models/Coupon');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { sendSuccess, getPagination, buildPaginationMeta } = require('../utils/apiResponse');
const generateOrderNumber = require('../utils/generateOrderNumber');
const { buildCartSummary } = require('./cartController');

const VALID_ITEM_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
  'Returned',
  'Refunded',
];

// Derives the order-level aggregate status from its item-level statuses
const deriveOrderStatus = (items) => {
  const statuses = items.map((i) => i.status);
  if (statuses.every((s) => s === 'Delivered')) return 'Delivered';
  if (statuses.every((s) => s === 'Cancelled')) return 'Cancelled';
  if (statuses.some((s) => s === 'Delivered') && statuses.some((s) => s === 'Cancelled')) {
    return 'Partially Delivered';
  }
  if (statuses.some((s) => s === 'Cancelled') && !statuses.every((s) => s === 'Cancelled')) {
    return 'Partially Cancelled';
  }
  if (statuses.every((s) => s === 'Shipped' || s === 'Delivered')) return 'Shipped';
  if (statuses.some((s) => s === 'Out for Delivery')) return 'Out for Delivery';
  if (statuses.some((s) => s === 'Processing')) return 'Processing';
  if (statuses.every((s) => s === 'Confirmed')) return 'Confirmed';
  return 'Pending';
};

// @desc    Create an order from the current cart (pre-payment)
// @route   POST /api/orders
// @access  Private/Customer
const createOrder = asyncHandler(async (req, res) => {
  const { addressId, paymentMethod } = req.body;
  if (!addressId) throw new ApiError(422, 'Shipping address is required');

  const address = await Address.findOne({ _id: addressId, user: req.user._id });
  if (!address) throw new ApiError(404, 'Address not found');

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) throw new ApiError(400, 'Your cart is empty');

  const summary = await buildCartSummary(cart);
  if (summary.issues.some((issue) => issue.toLowerCase().includes('only'))) {
    throw new ApiError(409, `Stock issue: ${summary.issues.join(' ')}`);
  }

  // Re-verify stock and prices from live product data, build order items with commission split
  const orderItems = [];
  for (const sellerGroup of summary.sellers) {
    const sellerDoc = await Seller.findById(sellerGroup.seller._id);
    for (const item of sellerGroup.items) {
      const product = await Product.findById(item.product._id);
      if (!product || product.status !== 'active') {
        throw new ApiError(409, `"${item.product.title}" is no longer available`);
      }
      if (product.stock < item.quantity) {
        throw new ApiError(409, `Only ${product.stock} unit(s) of "${product.title}" left in stock`);
      }
      const commissionPercent = sellerDoc.commissionPercent;
      const lineTotal = item.unitPrice * item.quantity;
      const commissionAmount = Math.round(((lineTotal * commissionPercent) / 100) * 100) / 100;
      const sellerEarning = Math.round((lineTotal - commissionAmount) * 100) / 100;

      orderItems.push({
        product: product._id,
        seller: sellerDoc._id,
        titleSnapshot: product.title,
        imageSnapshot: product.images[0]?.url || '',
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        commissionPercent,
        commissionAmount,
        sellerEarning,
        lineTotal,
        status: 'Pending',
        statusHistory: [{ status: 'Pending', note: 'Order placed' }],
      });
    }
  }

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    customer: req.user._id,
    items: orderItems,
    shippingAddress: {
      fullName: address.fullName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      country: address.country,
    },
    coupon: summary.coupon || undefined,
    pricing: summary.pricing,
    payment: {
      method: paymentMethod === 'cod' ? 'cod' : 'razorpay',
      status: 'pending',
    },
    orderStatus: 'Pending',
  });

  // Decrement stock immediately to prevent overselling while payment is in progress
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
  }

  if (summary.coupon) {
    await Coupon.findOneAndUpdate({ code: summary.coupon.code }, { $inc: { usedCount: 1 } });
  }

  sendSuccess(res, 201, 'Order created. Proceed to payment.', { order });
});

// @desc    Get logged-in customer's orders
// @route   GET /api/orders/my
// @access  Private/Customer
const getMyOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 10);
  const filter = { customer: req.user._id };

  const [orders, totalCount] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Orders fetched', {
    orders,
    pagination: buildPaginationMeta(page, limit, totalCount),
  });
});

// @desc    Get a single order (owner customer, involved seller, or admin)
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('customer', 'name email phone');
  if (!order) throw new ApiError(404, 'Order not found');

  if (req.user.role === 'customer' && order.customer._id.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have access to this order');
  }
  if (req.user.role === 'seller') {
    const seller = await Seller.findOne({ user: req.user._id });
    const hasItems = order.items.some((i) => i.seller.toString() === seller?._id?.toString());
    if (!hasItems) throw new ApiError(403, 'You do not have access to this order');
  }

  sendSuccess(res, 200, 'Order fetched', { order });
});

// @desc    Customer cancels an eligible order item
// @route   PUT /api/orders/:id/items/:itemId/cancel
// @access  Private/Customer
const cancelOrderItem = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have access to this order');
  }

  const item = order.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Order item not found');

  const cancellableStatuses = ['Pending', 'Confirmed', 'Processing'];
  if (!cancellableStatuses.includes(item.status)) {
    throw new ApiError(409, `Item with status "${item.status}" can no longer be cancelled`);
  }

  item.status = 'Cancelled';
  item.cancelReason = req.body.reason || 'Cancelled by customer';
  item.statusHistory.push({ status: 'Cancelled', note: item.cancelReason });

  // Restock
  await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });

  order.orderStatus = deriveOrderStatus(order.items);
  await order.save();

  sendSuccess(res, 200, 'Order item cancelled', { order });
});

// @desc    Customer requests a return for a delivered item
// @route   PUT /api/orders/:id/items/:itemId/return
// @access  Private/Customer
const requestReturn = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have access to this order');
  }

  const item = order.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Order item not found');
  if (item.status !== 'Delivered') {
    throw new ApiError(409, 'Only delivered items are eligible for return');
  }
  if (!req.body.reason) throw new ApiError(422, 'A return reason is required');

  item.status = 'Return Requested';
  item.returnReason = req.body.reason;
  item.statusHistory.push({ status: 'Return Requested', note: req.body.reason });

  order.orderStatus = deriveOrderStatus(order.items);
  await order.save();

  sendSuccess(res, 200, 'Return requested', { order });
});

// @desc    Seller: get orders containing their products
// @route   GET /api/orders/seller/mine
// @access  Private/Seller
const getSellerOrders = asyncHandler(async (req, res) => {
  const seller = await Seller.findOne({ user: req.user._id });
  if (!seller) throw new ApiError(404, 'Seller profile not found');

  const { page, limit, skip } = getPagination(req.query, 10);
  const matchStage = { 'items.seller': seller._id };
  if (req.query.status) {
    matchStage['items.status'] = req.query.status;
  }

  const orders = await Order.find(matchStage)
    .populate('customer', 'name email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  // Only expose this seller's own items within each order
  const scoped = orders.map((order) => {
    const obj = order.toObject();
    obj.items = obj.items.filter((i) => i.seller.toString() === seller._id.toString());
    return obj;
  });

  const totalCount = await Order.countDocuments(matchStage);

  sendSuccess(res, 200, 'Seller orders fetched', {
    orders: scoped,
    pagination: buildPaginationMeta(page, limit, totalCount),
  });
});

// @desc    Seller updates status of their own line item within an order
// @route   PUT /api/orders/:id/items/:itemId/status
// @access  Private/Seller
const updateItemStatusBySeller = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowedTransitions = ['Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
  if (!allowedTransitions.includes(status)) {
    throw new ApiError(422, `Sellers may only set status to one of: ${allowedTransitions.join(', ')}`);
  }

  const seller = await Seller.findOne({ user: req.user._id });
  if (!seller) throw new ApiError(404, 'Seller profile not found');

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  const item = order.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Order item not found');
  if (item.seller.toString() !== seller._id.toString()) {
    throw new ApiError(403, 'You can only update items from your own store');
  }
  if (['Cancelled', 'Returned', 'Refunded'].includes(item.status)) {
    throw new ApiError(409, `Cannot update an item that is already ${item.status}`);
  }

  item.status = status;
  item.statusHistory.push({ status, note: `Updated by seller` });

  if (status === 'Delivered') {
    seller.totalSales += item.sellerEarning;
    seller.totalRevenue += item.lineTotal;
    seller.totalOrders += 1;
    await Product.findByIdAndUpdate(item.product, { $inc: { numSold: item.quantity } });
    await seller.save();
  }

  order.orderStatus = deriveOrderStatus(order.items);
  await order.save();

  await Notification.create({
    user: order.customer,
    type: 'order_status',
    title: 'Order status updated',
    message: `"${item.titleSnapshot}" is now ${status}`,
    link: `/orders/${order._id}`,
  });

  sendSuccess(res, 200, 'Item status updated', { order });
});

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrderItem,
  requestReturn,
  getSellerOrders,
  updateItemStatusBySeller,
  deriveOrderStatus,
  VALID_ITEM_STATUSES,
};
