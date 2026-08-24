const asyncHandler = require('express-async-handler');
const Coupon = require('../models/Coupon');
const Seller = require('../models/Seller');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');

// @desc    List active coupons (for customers to browse available offers)
// @route   GET /api/coupons
// @access  Public
const getActiveCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find({ isActive: true, expiresAt: { $gt: new Date() } }).select(
    'code description discountType discountValue maxDiscountAmount minOrderAmount expiresAt'
  );
  sendSuccess(res, 200, 'Active coupons fetched', { coupons });
});

// @desc    List all coupons (admin) or own coupons (seller)
// @route   GET /api/coupons/manage
// @access  Private/Seller,Admin
const getManagedCoupons = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === 'seller') {
    const seller = await Seller.findOne({ user: req.user._id });
    if (!seller) throw new ApiError(404, 'Seller profile not found');
    filter = { seller: seller._id };
  }
  const coupons = await Coupon.find(filter).sort({ createdAt: -1 });
  sendSuccess(res, 200, 'Coupons fetched', { coupons });
});

// @desc    Create a coupon (admin: platform-wide, seller: scoped to their store)
// @route   POST /api/coupons
// @access  Private/Seller,Admin
const createCoupon = asyncHandler(async (req, res) => {
  const existing = await Coupon.findOne({ code: req.body.code.toUpperCase() });
  if (existing) throw new ApiError(409, 'A coupon with this code already exists');

  let sellerId = null;
  if (req.user.role === 'seller') {
    const seller = await Seller.findOne({ user: req.user._id });
    if (!seller) throw new ApiError(404, 'Seller profile not found');
    sellerId = seller._id;
  }

  const coupon = await Coupon.create({
    ...req.body,
    code: req.body.code.toUpperCase(),
    seller: sellerId,
  });

  sendSuccess(res, 201, 'Coupon created', { coupon });
});

// @desc    Update a coupon (owner seller or admin)
// @route   PUT /api/coupons/:id
// @access  Private/Seller,Admin
const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');

  if (req.user.role === 'seller') {
    const seller = await Seller.findOne({ user: req.user._id });
    if (!coupon.seller || coupon.seller.toString() !== seller._id.toString()) {
      throw new ApiError(403, 'You can only edit your own coupons');
    }
  }

  const editable = [
    'description',
    'discountType',
    'discountValue',
    'maxDiscountAmount',
    'minOrderAmount',
    'usageLimit',
    'expiresAt',
    'isActive',
  ];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) coupon[field] = req.body[field];
  });

  await coupon.save();
  sendSuccess(res, 200, 'Coupon updated', { coupon });
});

// @desc    Delete a coupon (owner seller or admin)
// @route   DELETE /api/coupons/:id
// @access  Private/Seller,Admin
const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');

  if (req.user.role === 'seller') {
    const seller = await Seller.findOne({ user: req.user._id });
    if (!coupon.seller || coupon.seller.toString() !== seller._id.toString()) {
      throw new ApiError(403, 'You can only delete your own coupons');
    }
  }

  await coupon.deleteOne();
  sendSuccess(res, 200, 'Coupon deleted');
});

module.exports = { getActiveCoupons, getManagedCoupons, createCoupon, updateCoupon, deleteCoupon };
