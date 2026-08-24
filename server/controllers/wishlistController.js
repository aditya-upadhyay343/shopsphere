const asyncHandler = require('express-async-handler');
const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');

// @desc    Get wishlist
// @route   GET /api/wishlist
// @access  Private
const getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
    path: 'products',
    select: 'title price discountPercent images ratingAverage ratingCount stock status',
  });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [] });
  }
  sendSuccess(res, 200, 'Wishlist fetched', { wishlist });
});

// @desc    Add product to wishlist
// @route   POST /api/wishlist/:productId
// @access  Private
const addToWishlist = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product) throw new ApiError(404, 'Product not found');

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) wishlist = await Wishlist.create({ user: req.user._id, products: [] });

  if (!wishlist.products.some((p) => p.toString() === req.params.productId)) {
    wishlist.products.push(product._id);
    await wishlist.save();
  }

  sendSuccess(res, 200, 'Added to wishlist', { wishlist });
});

// @desc    Remove product from wishlist
// @route   DELETE /api/wishlist/:productId
// @access  Private
const removeFromWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) throw new ApiError(404, 'Wishlist not found');

  wishlist.products = wishlist.products.filter((p) => p.toString() !== req.params.productId);
  await wishlist.save();

  sendSuccess(res, 200, 'Removed from wishlist', { wishlist });
});

// @desc    Move a wishlist item into the cart
// @route   POST /api/wishlist/:productId/move-to-cart
// @access  Private
const moveToCart = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product || product.status !== 'active') throw new ApiError(404, 'Product not found');
  if (product.stock < 1) throw new ApiError(409, 'Product is out of stock');

  const [wishlist, cart] = await Promise.all([
    Wishlist.findOne({ user: req.user._id }),
    Cart.findOne({ user: req.user._id }),
  ]);

  const finalPrice =
    Math.round((product.price - (product.price * product.discountPercent) / 100) * 100) / 100;

  const targetCart = cart || (await Cart.create({ user: req.user._id, items: [] }));
  const existing = targetCart.items.find((i) => i.product.toString() === req.params.productId);
  if (existing) {
    existing.quantity += 1;
  } else {
    targetCart.items.push({
      product: product._id,
      seller: product.seller,
      quantity: 1,
      priceSnapshot: finalPrice,
    });
  }
  await targetCart.save();

  if (wishlist) {
    wishlist.products = wishlist.products.filter((p) => p.toString() !== req.params.productId);
    await wishlist.save();
  }

  sendSuccess(res, 200, 'Moved to cart');
});

module.exports = { getWishlist, addToWishlist, removeFromWishlist, moveToCart };
