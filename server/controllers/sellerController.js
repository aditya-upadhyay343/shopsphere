const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Seller = require('../models/Seller');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { uploadImage } = require('../config/cloudinary');
const { bufferToDataUri } = require('../middleware/upload');

const getOwnSellerOrThrow = async (userId) => {
  const seller = await Seller.findOne({ user: userId });
  if (!seller) throw new ApiError(404, 'Seller profile not found');
  return seller;
};

// @desc    Get seller's own storefront profile
// @route   GET /api/sellers/me
// @access  Private/Seller
const getMyProfile = asyncHandler(async (req, res) => {
  const seller = await getOwnSellerOrThrow(req.user._id);
  sendSuccess(res, 200, 'Seller profile fetched', { seller });
});

// @desc    Update seller storefront profile
// @route   PUT /api/sellers/me
// @access  Private/Seller
const updateMyProfile = asyncHandler(async (req, res) => {
  const seller = await getOwnSellerOrThrow(req.user._id);

  const editable = ['storeName', 'storeDescription', 'gstNumber', 'businessAddress', 'bankDetails'];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) seller[field] = req.body[field];
  });

  if (req.file) {
    const uploaded = await uploadImage(bufferToDataUri(req.file), 'shopsphere/sellers');
    seller.logo = { url: uploaded.url, public_id: uploaded.public_id };
  }

  await seller.save();
  sendSuccess(res, 200, 'Store profile updated', { seller });
});

// @desc    Seller dashboard summary stats
// @route   GET /api/sellers/dashboard
// @access  Private/Seller
const getDashboardStats = asyncHandler(async (req, res) => {
  const seller = await getOwnSellerOrThrow(req.user._id);
  const sellerId = seller._id;

  const [totalProducts, lowStockProducts, outOfStockProducts] = await Promise.all([
    Product.countDocuments({ seller: sellerId }),
    Product.countDocuments({ seller: sellerId, $expr: { $lte: ['$stock', '$lowStockThreshold'] }, stock: { $gt: 0 } }),
    Product.countDocuments({ seller: sellerId, stock: 0 }),
  ]);

  // Aggregate order-item level stats scoped to this seller's items only
  const orderStats = await Order.aggregate([
    { $unwind: '$items' },
    { $match: { 'items.seller': sellerId } },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        pendingOrders: {
          $sum: { $cond: [{ $in: ['$items.status', ['Pending', 'Confirmed', 'Processing']] }, 1, 0] },
        },
        deliveredRevenue: {
          $sum: { $cond: [{ $eq: ['$items.status', 'Delivered'] }, '$items.sellerEarning', 0] },
        },
        deliveredUnits: {
          $sum: { $cond: [{ $eq: ['$items.status', 'Delivered'] }, '$items.quantity', 0] },
        },
      },
    },
  ]);

  const recentOrders = await Order.aggregate([
    { $unwind: '$items' },
    { $match: { 'items.seller': sellerId } },
    { $sort: { createdAt: -1 } },
    { $limit: 5 },
    {
      $project: {
        orderNumber: 1,
        createdAt: 1,
        'items.titleSnapshot': 1,
        'items.quantity': 1,
        'items.status': 1,
        'items.lineTotal': 1,
      },
    },
  ]);

  // Last 30 days sales trend (delivered items, grouped by day)
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const salesTrend = await Order.aggregate([
    { $unwind: '$items' },
    {
      $match: {
        'items.seller': sellerId,
        'items.status': 'Delivered',
        createdAt: { $gte: thirtyDaysAgo },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: '$items.sellerEarning' },
        units: { $sum: '$items.quantity' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const bestSellers = await Product.find({ seller: sellerId })
    .sort({ numSold: -1 })
    .limit(5)
    .select('title numSold price images');

  const stats = orderStats[0] || { totalOrders: 0, pendingOrders: 0, deliveredRevenue: 0, deliveredUnits: 0 };

  sendSuccess(res, 200, 'Dashboard stats fetched', {
    stats: {
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      totalOrders: stats.totalOrders,
      pendingOrders: stats.pendingOrders,
      totalRevenue: Math.round(stats.deliveredRevenue * 100) / 100,
      totalUnitsSold: stats.deliveredUnits,
      approvalStatus: seller.approvalStatus,
      commissionPercent: seller.commissionPercent,
    },
    recentOrders,
    salesTrend,
    bestSellers,
  });
});

// @desc    Public storefront view - a seller's active products
// @route   GET /api/sellers/:idOrSlug/storefront
// @access  Public
const getStorefront = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const seller = await Seller.findOne({
    $or: [{ storeSlug: idOrSlug }, { _id: idOrSlug.match(/^[0-9a-fA-F]{24}$/) ? idOrSlug : null }],
    approvalStatus: 'approved',
  });
  if (!seller) throw new ApiError(404, 'Store not found');

  const products = await Product.find({ seller: seller._id, status: 'active' })
    .select('title price discountPercent images ratingAverage ratingCount stock')
    .sort({ createdAt: -1 });

  sendSuccess(res, 200, 'Storefront fetched', { seller, products });
});

module.exports = { getMyProfile, updateMyProfile, getDashboardStats, getStorefront };
