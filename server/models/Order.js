const mongoose = require('mongoose');

// NOTE ON SCHEMA DESIGN:
// OrderItem is embedded inside Order rather than a separate top-level collection.
// Order items are never queried independently of their parent order, always fetched
// together, and never grow unbounded (one order has a handful of line items) - so
// embedding avoids an extra join on every order read while still letting each
// item carry its own seller, status and commission fields for multi-vendor logic.
const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true,
    },
    titleSnapshot: { type: String, required: true },
    imageSnapshot: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true }, // price customer paid per unit
    commissionPercent: { type: Number, required: true },
    commissionAmount: { type: Number, required: true },
    sellerEarning: { type: Number, required: true },
    lineTotal: { type: Number, required: true }, // unitPrice * quantity
    status: {
      type: String,
      enum: [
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
      ],
      default: 'Pending',
    },
    statusHistory: [
      {
        status: String,
        changedAt: { type: Date, default: Date.now },
        note: String,
      },
    ],
    cancelReason: String,
    returnReason: String,
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: [orderItemSchema],
    shippingAddress: {
      fullName: String,
      phone: String,
      line1: String,
      line2: String,
      city: String,
      state: String,
      pincode: String,
      country: String,
    },
    coupon: {
      code: String,
      discountAmount: { type: Number, default: 0 },
    },
    pricing: {
      subtotal: { type: Number, required: true },
      shippingTotal: { type: Number, default: 0 },
      taxTotal: { type: Number, default: 0 },
      discountTotal: { type: Number, default: 0 },
      grandTotal: { type: Number, required: true },
    },
    payment: {
      method: {
        type: String,
        enum: ['razorpay', 'cod', 'demo'],
        default: 'demo',
      },
      status: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending',
      },
      razorpayOrderId: String,
      razorpayPaymentId: String,
      razorpaySignature: String,
      paidAt: Date,
    },
    orderStatus: {
      // Aggregate/derived overall status for quick display
      type: String,
      enum: [
        'Pending',
        'Confirmed',
        'Processing',
        'Shipped',
        'Out for Delivery',
        'Delivered',
        'Cancelled',
        'Partially Delivered',
        'Partially Cancelled',
      ],
      default: 'Pending',
    },
    isPaid: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ 'items.seller': 1 });

module.exports = mongoose.model('Order', orderSchema);
