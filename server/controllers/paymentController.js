const asyncHandler = require('express-async-handler');
const crypto = require('crypto');
const { razorpay, isRazorpayConfigured } = require('../config/razorpay');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');

// @desc    Create a Razorpay payment order for an existing ShopSphere order
//          (or auto-complete instantly in demo mode if no Razorpay keys are set)
// @route   POST /api/payments/create
// @access  Private/Customer
const createPayment = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!orderId) throw new ApiError(422, 'orderId is required');

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have access to this order');
  }
  if (order.isPaid) throw new ApiError(409, 'This order has already been paid');

  // COD orders skip the payment gateway entirely
  if (order.payment.method === 'cod') {
    order.payment.status = 'pending'; // becomes 'paid' on delivery in a real COD flow
    order.orderStatus = 'Confirmed';
    order.items.forEach((item) => {
      item.status = 'Confirmed';
      item.statusHistory.push({ status: 'Confirmed', note: 'Cash on Delivery order confirmed' });
    });
    await order.save();
    return sendSuccess(res, 200, 'Cash on Delivery order confirmed', { order, demoMode: false, codOrder: true });
  }

  const amountInPaise = Math.round(order.pricing.grandTotal * 100);

  if (!isRazorpayConfigured()) {
    // ---- DEMO PAYMENT MODE ----
    // No Razorpay credentials configured: simulate a successful payment instantly
    // so the full order flow remains testable end-to-end without real credentials.
    order.payment.status = 'paid';
    order.payment.method = 'demo';
    order.payment.paidAt = new Date();
    order.isPaid = true;
    order.orderStatus = 'Confirmed';
    order.items.forEach((item) => {
      item.status = 'Confirmed';
      item.statusHistory.push({ status: 'Confirmed', note: 'Demo payment auto-confirmed (no gateway configured)' });
    });
    await order.save();

    await Payment.create({
      order: order._id,
      user: req.user._id,
      amount: order.pricing.grandTotal,
      method: 'demo',
      status: 'success',
    });

    await Notification.create({
      user: order.customer,
      type: 'order_placed',
      title: 'Order confirmed (demo payment)',
      message: `Order ${order.orderNumber} was confirmed using demo payment mode.`,
      link: `/orders/${order._id}`,
    });

    return sendSuccess(res, 200, 'Payment completed in demo mode', {
      demoMode: true,
      order,
    });
  }

  // ---- REAL RAZORPAY MODE ----
  const razorpayOrder = await razorpay.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt: order.orderNumber,
    notes: { shopSphereOrderId: order._id.toString() },
  });

  order.payment.razorpayOrderId = razorpayOrder.id;
  await order.save();

  await Payment.create({
    order: order._id,
    user: req.user._id,
    amount: order.pricing.grandTotal,
    method: 'razorpay',
    status: 'created',
    razorpayOrderId: razorpayOrder.id,
  });

  sendSuccess(res, 200, 'Razorpay order created', {
    demoMode: false,
    razorpayOrderId: razorpayOrder.id,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID,
    amount: amountInPaise,
    currency: 'INR',
    orderId: order._id,
  });
});

// @desc    Verify Razorpay payment signature after checkout completes on the frontend
// @route   POST /api/payments/verify
// @access  Private/Customer
const verifyPayment = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(422, 'Missing payment verification fields');
  }

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have access to this order');
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const isValid = expectedSignature === razorpay_signature;

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });

  if (!isValid) {
    if (payment) {
      payment.status = 'failed';
      payment.failureReason = 'Signature verification failed';
      await payment.save();
    }
    order.payment.status = 'failed';
    await order.save();
    throw new ApiError(400, 'Payment verification failed. Signature mismatch.');
  }

  order.payment.status = 'paid';
  order.payment.razorpayPaymentId = razorpay_payment_id;
  order.payment.razorpaySignature = razorpay_signature;
  order.payment.paidAt = new Date();
  order.isPaid = true;
  order.orderStatus = 'Confirmed';
  order.items.forEach((item) => {
    item.status = 'Confirmed';
    item.statusHistory.push({ status: 'Confirmed', note: 'Payment verified' });
  });
  await order.save();

  if (payment) {
    payment.status = 'success';
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    await payment.save();
  }

  await Notification.create({
    user: order.customer,
    type: 'order_placed',
    title: 'Payment successful',
    message: `Order ${order.orderNumber} has been confirmed.`,
    link: `/orders/${order._id}`,
  });

  sendSuccess(res, 200, 'Payment verified successfully', { order });
});

// @desc    Handle a failed payment reported by the frontend (e.g. user closed checkout)
// @route   POST /api/payments/failed
// @access  Private/Customer
const markPaymentFailed = asyncHandler(async (req, res) => {
  const { orderId, reason } = req.body;
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have access to this order');
  }

  order.payment.status = 'failed';
  await order.save();

  await Payment.findOneAndUpdate(
    { order: order._id },
    { status: 'failed', failureReason: reason || 'Payment cancelled or failed on gateway' },
    { sort: { createdAt: -1 } }
  );

  sendSuccess(res, 200, 'Payment marked as failed', { order });
});

module.exports = { createPayment, verifyPayment, markPaymentFailed };
