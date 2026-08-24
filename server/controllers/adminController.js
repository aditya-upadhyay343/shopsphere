const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Seller = require('../models/Seller');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { sendSuccess, getPagination, buildPaginationMeta } = require('../utils/apiResponse');

// ---------- DASHBOARD ----------

// @desc    Admin dashboard summary
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getDashboard = asyncHandler(async (req, res) => {
  const [totalUsers, totalSellers, pendingSellers, totalProducts, totalOrders] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Seller.countDocuments({ approvalStatus: 'approved' }),
    Seller.countDocuments({ approvalStatus: 'pending' }),
    Product.countDocuments(),
    Order.countDocuments(),
  ]);

  const revenueStats = await Order.aggregate([
    { $unwind: '$items' },
    { $match: { 'items.status': 'Delivered' } },
    {
      $group: {
        _id: null,
        grossSales: { $sum: '$items.lineTotal' },
        platformCommission: { $sum: '$items.commissionAmount' },
        sellerEarnings: { $sum: '$items.sellerEarning' },
        unitsSold: { $sum: '$items.quantity' },
      },
    },
  ]);

  const pendingOrders = await Order.countDocuments({
    'items.status': { $in: ['Pending', 'Confirmed', 'Processing'] },
  });

  const recentUsers = await User.find({ role: 'customer' })
    .sort({ createdAt: -1 })
    .limit(5)
    .select('name email createdAt');

  const recentOrders = await Order.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('customer', 'name email')
    .select('orderNumber pricing.grandTotal orderStatus createdAt customer');

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const salesChart = await Order.aggregate([
    { $unwind: '$items' },
    { $match: { 'items.status': 'Delivered', createdAt: { $gte: thirtyDaysAgo } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        grossSales: { $sum: '$items.lineTotal' },
        commission: { $sum: '$items.commissionAmount' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const revenue = revenueStats[0] || {
    grossSales: 0,
    platformCommission: 0,
    sellerEarnings: 0,
    unitsSold: 0,
  };

  sendSuccess(res, 200, 'Admin dashboard fetched', {
    stats: {
      totalUsers,
      totalSellers,
      pendingSellers,
      totalProducts,
      totalOrders,
      pendingOrders,
      grossSales: Math.round(revenue.grossSales * 100) / 100,
      platformRevenue: Math.round(revenue.platformCommission * 100) / 100,
      sellerEarnings: Math.round(revenue.sellerEarnings * 100) / 100,
      unitsSold: revenue.unitsSold,
    },
    recentUsers,
    recentOrders,
    salesChart,
  });
});

// ---------- USERS ----------

// @desc    List all users (filterable by role)
// @route   GET /api/admin/users
// @access  Private/Admin
const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    filter.$or = [
      { name: new RegExp(req.query.search, 'i') },
      { email: new RegExp(req.query.search, 'i') },
    ];
  }

  const [users, totalCount] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Users fetched', {
    users,
    pagination: buildPaginationMeta(page, limit, totalCount),
  });
});

// @desc    Activate/deactivate a user account
// @route   PUT /api/admin/users/:id/status
// @access  Private/Admin
const setUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(403, 'Cannot deactivate an admin account');

  user.isActive = Boolean(isActive);
  await user.save();

  sendSuccess(res, 200, `User ${isActive ? 'activated' : 'deactivated'}`, { user: user.toSafeObject() });
});

// ---------- SELLERS ----------

// @desc    List sellers (filterable by approval status)
// @route   GET /api/admin/sellers
// @access  Private/Admin
const getSellers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20);
  const filter = {};
  if (req.query.status) filter.approvalStatus = req.query.status;

  const [sellers, totalCount] = await Promise.all([
    Seller.find(filter).populate('user', 'name email phone isActive').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Seller.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Sellers fetched', {
    sellers,
    pagination: buildPaginationMeta(page, limit, totalCount),
  });
});

// @desc    Approve a pending seller
// @route   PUT /api/admin/sellers/:id/approve
// @access  Private/Admin
const approveSeller = asyncHandler(async (req, res) => {
  const seller = await Seller.findById(req.params.id);
  if (!seller) throw new ApiError(404, 'Seller not found');

  seller.approvalStatus = 'approved';
  seller.rejectionReason = undefined;
  await seller.save();

  await Notification.create({
    user: seller.user,
    type: 'seller_approved',
    title: 'Seller account approved',
    message: `Congratulations! Your store "${seller.storeName}" has been approved. You can now list products.`,
    link: '/seller/dashboard',
  });

  sendSuccess(res, 200, 'Seller approved', { seller });
});

// @desc    Reject a pending seller
// @route   PUT /api/admin/sellers/:id/reject
// @access  Private/Admin
const rejectSeller = asyncHandler(async (req, res) => {
  const seller = await Seller.findById(req.params.id);
  if (!seller) throw new ApiError(404, 'Seller not found');

  seller.approvalStatus = 'rejected';
  seller.rejectionReason = req.body.reason || 'Did not meet marketplace requirements';
  await seller.save();

  await Notification.create({
    user: seller.user,
    type: 'seller_rejected',
    title: 'Seller application rejected',
    message: `Your store "${seller.storeName}" application was rejected: ${seller.rejectionReason}`,
  });

  sendSuccess(res, 200, 'Seller rejected', { seller });
});

// @desc    Suspend an approved seller (their products stay listed but they can't manage them further)
// @route   PUT /api/admin/sellers/:id/suspend
// @access  Private/Admin
const suspendSeller = asyncHandler(async (req, res) => {
  const seller = await Seller.findById(req.params.id);
  if (!seller) throw new ApiError(404, 'Seller not found');

  seller.approvalStatus = 'suspended';
  await seller.save();
  await Product.updateMany({ seller: seller._id }, { status: 'draft' });

  sendSuccess(res, 200, 'Seller suspended and their products unpublished', { seller });
});

// @desc    Update a seller's commission percent
// @route   PUT /api/admin/sellers/:id/commission
// @access  Private/Admin
const updateSellerCommission = asyncHandler(async (req, res) => {
  const { commissionPercent } = req.body;
  if (commissionPercent === undefined || commissionPercent < 0 || commissionPercent > 100) {
    throw new ApiError(422, 'commissionPercent must be between 0 and 100');
  }
  const seller = await Seller.findByIdAndUpdate(
    req.params.id,
    { commissionPercent },
    { new: true }
  );
  if (!seller) throw new ApiError(404, 'Seller not found');

  sendSuccess(res, 200, 'Commission updated', { seller });
});

// ---------- PRODUCTS ----------

// @desc    Admin: list all products across all sellers
// @route   GET /api/admin/products
// @access  Private/Admin
const getAllProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) filter.title = new RegExp(req.query.search, 'i');

  const [products, totalCount] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .populate({ path: 'seller', select: 'storeName' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Products fetched', {
    products,
    pagination: buildPaginationMeta(page, limit, totalCount),
  });
});

// @desc    Admin: block/unblock a product (remove inappropriate listings)
// @route   PUT /api/admin/products/:id/status
// @access  Private/Admin
const setProductStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'draft', 'blocked'].includes(status)) {
    throw new ApiError(422, 'status must be active, draft, or blocked');
  }
  const product = await Product.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!product) throw new ApiError(404, 'Product not found');

  sendSuccess(res, 200, 'Product status updated', { product });
});

// ---------- ORDERS ----------

// @desc    Admin: list all orders
// @route   GET /api/admin/orders
// @access  Private/Admin
const getAllOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20);
  const filter = {};
  if (req.query.status) filter.orderStatus = req.query.status;
  if (req.query.paymentStatus) filter['payment.status'] = req.query.paymentStatus;

  const [orders, totalCount] = await Promise.all([
    Order.find(filter).populate('customer', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Orders fetched', {
    orders,
    pagination: buildPaginationMeta(page, limit, totalCount),
  });
});

// ---------- REVIEWS ----------

// @desc    Admin: hide/unhide a review (moderation)
// @route   PUT /api/admin/reviews/:id/status
// @access  Private/Admin
const setReviewStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['visible', 'hidden'].includes(status)) {
    throw new ApiError(422, 'status must be visible or hidden');
  }
  const review = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!review) throw new ApiError(404, 'Review not found');

  sendSuccess(res, 200, 'Review status updated', { review });
});

module.exports = {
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
};
