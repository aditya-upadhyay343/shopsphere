const asyncHandler = require('express-async-handler');
const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const { sendSuccess, getPagination, buildPaginationMeta } = require('../utils/apiResponse');

// Recomputes and stores a product's aggregate rating
const recalculateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { product: productId, status: 'visible' } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const avg = stats[0]?.avg || 0;
  const count = stats[0]?.count || 0;

  await Product.findByIdAndUpdate(productId, {
    ratingAverage: Math.round(avg * 10) / 10,
    ratingCount: count,
  });
};

// @desc    Get reviews for a product
// @route   GET /api/reviews/product/:productId
// @access  Public
const getProductReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 10);
  const filter = { product: req.params.productId, status: 'visible' };

  const [reviews, totalCount] = await Promise.all([
    Review.find(filter)
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Reviews fetched', {
    reviews,
    pagination: buildPaginationMeta(page, limit, totalCount),
  });
});

// @desc    Create a review - only for products the user purchased and received
// @route   POST /api/reviews/product/:productId
// @access  Private/Customer
const createReview = asyncHandler(async (req, res) => {
  const { rating, title, comment, orderId } = req.body;
  const { productId } = req.params;

  if (!orderId) throw new ApiError(422, 'orderId is required to verify your purchase');

  const order = await Order.findOne({ _id: orderId, customer: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found for this account');

  const purchasedItem = order.items.find(
    (i) => i.product.toString() === productId && i.status === 'Delivered'
  );
  if (!purchasedItem) {
    throw new ApiError(
      403,
      'You can only review products from orders that have been delivered to you'
    );
  }

  const existing = await Review.findOne({ product: productId, user: req.user._id, order: orderId });
  if (existing) throw new ApiError(409, 'You have already reviewed this product for this order');

  const review = await Review.create({
    product: productId,
    user: req.user._id,
    order: orderId,
    rating,
    title,
    comment,
    isVerifiedPurchase: true,
  });

  await recalculateProductRating(productId);

  sendSuccess(res, 201, 'Review submitted', { review });
});

// @desc    Edit own review
// @route   PUT /api/reviews/:id
// @access  Private/Customer
const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({ _id: req.params.id, user: req.user._id });
  if (!review) throw new ApiError(404, 'Review not found');

  const { rating, title, comment } = req.body;
  if (rating) review.rating = rating;
  if (title !== undefined) review.title = title;
  if (comment) review.comment = comment;
  await review.save();

  await recalculateProductRating(review.product);

  sendSuccess(res, 200, 'Review updated', { review });
});

// @desc    Delete own review (or admin can delete any)
// @route   DELETE /api/reviews/:id
// @access  Private
const deleteReview = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin' ? { _id: req.params.id } : { _id: req.params.id, user: req.user._id };
  const review = await Review.findOne(filter);
  if (!review) throw new ApiError(404, 'Review not found');

  const productId = review.product;
  await review.deleteOne();
  await recalculateProductRating(productId);

  sendSuccess(res, 200, 'Review deleted');
});

module.exports = { getProductReviews, createReview, updateReview, deleteReview };
