const asyncHandler = require('express-async-handler');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');

// Recomputes cart totals server-side (never trust client-sent prices).
// Handles multi-seller carts by grouping items per seller for display.
const buildCartSummary = async (cart) => {
  const populated = await cart.populate({
    path: 'items.product',
    select: 'title images price discountPercent stock status seller shipping',
    populate: { path: 'seller', select: 'storeName' },
  });

  const groupedBySeller = {};
  let subtotal = 0;
  let shippingTotal = 0;
  const issues = [];

  for (const item of populated.items) {
    const product = item.product;
    if (!product || product.status !== 'active') {
      issues.push(`A product in your cart is no longer available and was skipped from totals.`);
      continue;
    }
    const finalPrice =
      Math.round((product.price - (product.price * product.discountPercent) / 100) * 100) / 100;
    const lineTotal = finalPrice * item.quantity;
    subtotal += lineTotal;

    if (item.quantity > product.stock) {
      issues.push(`Only ${product.stock} unit(s) of "${product.title}" available (you have ${item.quantity} in cart).`);
    }

    const sellerId = product.seller?._id?.toString() || 'unknown';
    if (!groupedBySeller[sellerId]) {
      groupedBySeller[sellerId] = {
        seller: product.seller,
        items: [],
        sellerSubtotal: 0,
        sellerShipping: 0,
      };
      if (!product.shipping?.freeShipping) {
        groupedBySeller[sellerId].sellerShipping = product.shipping?.shippingCharge || 0;
        shippingTotal += groupedBySeller[sellerId].sellerShipping;
      }
    }
    groupedBySeller[sellerId].items.push({
      _id: item._id,
      product,
      quantity: item.quantity,
      unitPrice: finalPrice,
      lineTotal,
    });
    groupedBySeller[sellerId].sellerSubtotal += lineTotal;
  }

  let discountTotal = 0;
  let couponInfo = null;
  if (cart.couponCode) {
    const coupon = await Coupon.findOne({ code: cart.couponCode, isActive: true });
    if (coupon && new Date(coupon.expiresAt) > new Date() && subtotal >= coupon.minOrderAmount) {
      if (coupon.discountType === 'percent') {
        discountTotal = (subtotal * coupon.discountValue) / 100;
        if (coupon.maxDiscountAmount) {
          discountTotal = Math.min(discountTotal, coupon.maxDiscountAmount);
        }
      } else {
        discountTotal = coupon.discountValue;
      }
      discountTotal = Math.round(Math.min(discountTotal, subtotal) * 100) / 100;
      couponInfo = { code: coupon.code, discountAmount: discountTotal };
    } else {
      issues.push('Applied coupon is no longer valid and was not counted in totals.');
    }
  }

  const taxTotal = Math.round((subtotal - discountTotal) * 0.05 * 100) / 100; // flat 5% GST-style tax
  const grandTotal = Math.round((subtotal - discountTotal + shippingTotal + taxTotal) * 100) / 100;

  return {
    cartId: cart._id,
    sellers: Object.values(groupedBySeller),
    pricing: {
      subtotal: Math.round(subtotal * 100) / 100,
      shippingTotal,
      taxTotal,
      discountTotal,
      grandTotal,
    },
    coupon: couponInfo,
    issues,
  };
};

// @desc    Get current user's cart
// @route   GET /api/cart
// @access  Private
const getCart = asyncHandler(async (req, res) => {
  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }
  const summary = await buildCartSummary(cart);
  sendSuccess(res, 200, 'Cart fetched', { cart: summary });
});

// @desc    Add a product to cart (or increment quantity if already present)
// @route   POST /api/cart/items
// @access  Private
const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  if (!productId) throw new ApiError(422, 'productId is required');

  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') throw new ApiError(404, 'Product not found');
  if (product.stock < 1) throw new ApiError(409, 'This product is out of stock');

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

  const existingItem = cart.items.find((i) => i.product.toString() === productId);
  const finalPrice =
    Math.round((product.price - (product.price * product.discountPercent) / 100) * 100) / 100;

  if (existingItem) {
    const newQty = existingItem.quantity + Number(quantity);
    if (newQty > product.stock) {
      throw new ApiError(409, `Only ${product.stock} unit(s) available in stock`);
    }
    existingItem.quantity = newQty;
    existingItem.priceSnapshot = finalPrice;
  } else {
    if (Number(quantity) > product.stock) {
      throw new ApiError(409, `Only ${product.stock} unit(s) available in stock`);
    }
    cart.items.push({
      product: product._id,
      seller: product.seller,
      quantity: Number(quantity),
      priceSnapshot: finalPrice,
    });
  }

  await cart.save();
  const summary = await buildCartSummary(cart);
  sendSuccess(res, 200, 'Item added to cart', { cart: summary });
});

// @desc    Update quantity of a cart item
// @route   PUT /api/cart/items/:itemId
// @access  Private
const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) throw new ApiError(422, 'Quantity must be at least 1');

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found');

  const item = cart.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Cart item not found');

  const product = await Product.findById(item.product);
  if (!product) throw new ApiError(404, 'Product no longer exists');
  if (quantity > product.stock) {
    throw new ApiError(409, `Only ${product.stock} unit(s) available in stock`);
  }

  item.quantity = quantity;
  await cart.save();

  const summary = await buildCartSummary(cart);
  sendSuccess(res, 200, 'Cart item updated', { cart: summary });
});

// @desc    Remove an item from cart
// @route   DELETE /api/cart/items/:itemId
// @access  Private
const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found');

  cart.items = cart.items.filter((i) => i._id.toString() !== req.params.itemId);
  await cart.save();

  const summary = await buildCartSummary(cart);
  sendSuccess(res, 200, 'Item removed from cart', { cart: summary });
});

// @desc    Apply a coupon code to cart
// @route   POST /api/cart/coupon
// @access  Private
const applyCoupon = asyncHandler(async (req, res) => {
  const { code } = req.body;
  if (!code) throw new ApiError(422, 'Coupon code is required');

  const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
  if (!coupon) throw new ApiError(404, 'Invalid coupon code');
  if (new Date(coupon.expiresAt) < new Date()) throw new ApiError(410, 'This coupon has expired');
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(410, 'This coupon has reached its usage limit');
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found');

  cart.couponCode = coupon.code;
  await cart.save();

  const summary = await buildCartSummary(cart);
  if (!summary.coupon) {
    throw new ApiError(422, `Coupon requires a minimum order of ₹${coupon.minOrderAmount}`);
  }
  sendSuccess(res, 200, 'Coupon applied', { cart: summary });
});

// @desc    Remove coupon from cart
// @route   DELETE /api/cart/coupon
// @access  Private
const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found');
  cart.couponCode = null;
  await cart.save();
  const summary = await buildCartSummary(cart);
  sendSuccess(res, 200, 'Coupon removed', { cart: summary });
});

// @desc    Clear entire cart
// @route   DELETE /api/cart
// @access  Private
const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = [];
    cart.couponCode = null;
    await cart.save();
  }
  sendSuccess(res, 200, 'Cart cleared');
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  applyCoupon,
  removeCoupon,
  clearCart,
  buildCartSummary,
};
