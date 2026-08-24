const asyncHandler = require('express-async-handler');
const slugify = require('slugify');
const Product = require('../models/Product');
const Seller = require('../models/Seller');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const { sendSuccess, getPagination, buildPaginationMeta } = require('../utils/apiResponse');
const { uploadImage, deleteImage } = require('../config/cloudinary');
const { bufferToDataUri } = require('../middleware/upload');

// @desc    List/search/filter products (public catalog)
// @route   GET /api/products
// @access  Public
const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    brand,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    sort,
    seller,
  } = req.query;

  const { page, limit, skip } = getPagination(req.query);

  const filter = { status: 'active' };

  if (search) {
    filter.$text = { $search: search };
  }
  if (category) {
    const cat = await Category.findOne({
      $or: [{ slug: category }, { _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null }],
    });
    if (cat) filter.category = cat._id;
  }
  if (brand) {
    filter.brand = { $in: brand.split(',').map((b) => new RegExp(`^${b}$`, 'i')) };
  }
  if (seller) {
    filter.seller = seller;
  }
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (minRating) {
    filter.ratingAverage = { $gte: Number(minRating) };
  }
  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  const sortMap = {
    priceLowHigh: { price: 1 },
    priceHighLow: { price: -1 },
    rating: { ratingAverage: -1 },
    newest: { createdAt: -1 },
    popular: { numSold: -1 },
    relevance: search ? { score: { $meta: 'textScore' } } : { createdAt: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const projection = search ? { score: { $meta: 'textScore' } } : {};

  const [products, totalCount] = await Promise.all([
    Product.find(filter, projection)
      .populate('category', 'name slug')
      .populate({ path: 'seller', select: 'storeName storeSlug ratingAverage approvalStatus' })
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Products fetched', {
    products,
    pagination: buildPaginationMeta(page, limit, totalCount),
  });
});

// @desc    Get single product details
// @route   GET /api/products/:id
// @access  Public
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('category', 'name slug')
    .populate({ path: 'seller', select: 'storeName storeSlug ratingAverage ratingCount approvalStatus' });

  if (!product) throw new ApiError(404, 'Product not found');

  // Related products from the same category, excluding this one
  const related = await Product.find({
    category: product.category?._id,
    _id: { $ne: product._id },
    status: 'active',
  })
    .limit(8)
    .select('title price discountPercent images ratingAverage ratingCount');

  sendSuccess(res, 200, 'Product fetched', { product, related });
});

// @desc    Get distinct brands (for filter UI)
// @route   GET /api/products/meta/brands
// @access  Public
const getBrands = asyncHandler(async (req, res) => {
  const brands = await Product.distinct('brand', { status: 'active' });
  sendSuccess(res, 200, 'Brands fetched', { brands: brands.filter(Boolean).sort() });
});

// Helper: resolves the Seller document for the logged-in seller user, enforcing approval
const getApprovedSellerOrThrow = async (userId) => {
  const seller = await Seller.findOne({ user: userId });
  if (!seller) throw new ApiError(404, 'Seller profile not found');
  if (seller.approvalStatus !== 'approved') {
    throw new ApiError(403, 'Your seller account must be approved by an admin before you can manage products');
  }
  return seller;
};

// @desc    Create a product (seller only)
// @route   POST /api/products
// @access  Private/Seller
const createProduct = asyncHandler(async (req, res) => {
  const seller = await getApprovedSellerOrThrow(req.user._id);

  const category = await Category.findById(req.body.category);
  if (!category) throw new ApiError(404, 'Category not found');

  let images = [];
  if (req.files && req.files.length > 0) {
    images = await Promise.all(
      req.files.map(async (file) => {
        const uploaded = await uploadImage(bufferToDataUri(file), 'shopsphere/products');
        return { url: uploaded.url, public_id: uploaded.public_id };
      })
    );
  }

  let specifications = [];
  if (req.body.specifications) {
    try {
      specifications = JSON.parse(req.body.specifications);
    } catch (e) {
      specifications = [];
    }
  }

  const slug = `${slugify(req.body.title, { lower: true, strict: true })}-${Date.now().toString(36)}`;

  const product = await Product.create({
    title: req.body.title,
    slug,
    description: req.body.description,
    brand: req.body.brand || 'Generic',
    category: category._id,
    seller: seller._id,
    images,
    price: Number(req.body.price),
    discountPercent: Number(req.body.discountPercent || 0),
    stock: Number(req.body.stock),
    lowStockThreshold: Number(req.body.lowStockThreshold || 5),
    specifications,
    shipping: {
      weightKg: Number(req.body.weightKg || 0.5),
      freeShipping: req.body.freeShipping === 'false' ? false : true,
      shippingCharge: Number(req.body.shippingCharge || 0),
      estimatedDays: Number(req.body.estimatedDays || 5),
    },
    status: 'active',
  });

  sendSuccess(res, 201, 'Product created successfully', { product });
});

// @desc    Update a product (owning seller or admin only)
// @route   PUT /api/products/:id
// @access  Private/Seller,Admin
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  if (req.user.role === 'seller') {
    const seller = await getApprovedSellerOrThrow(req.user._id);
    if (product.seller.toString() !== seller._id.toString()) {
      throw new ApiError(403, 'You can only edit your own products');
    }
  }

  const editableFields = [
    'title',
    'description',
    'brand',
    'category',
    'price',
    'discountPercent',
    'stock',
    'lowStockThreshold',
    'status',
  ];
  editableFields.forEach((field) => {
    if (req.body[field] !== undefined) product[field] = req.body[field];
  });

  if (req.body.specifications) {
    try {
      product.specifications = JSON.parse(req.body.specifications);
    } catch (e) {
      // leave unchanged if malformed
    }
  }

  if (req.body.shipping) {
    try {
      product.shipping = { ...product.shipping.toObject(), ...JSON.parse(req.body.shipping) };
    } catch (e) {
      // leave unchanged
    }
  }

  if (req.files && req.files.length > 0) {
    const newImages = await Promise.all(
      req.files.map(async (file) => {
        const uploaded = await uploadImage(bufferToDataUri(file), 'shopsphere/products');
        return { url: uploaded.url, public_id: uploaded.public_id };
      })
    );
    product.images = [...product.images, ...newImages];
  }

  await product.save();
  sendSuccess(res, 200, 'Product updated successfully', { product });
});

// @desc    Delete a product image by public_id
// @route   DELETE /api/products/:id/images/:publicId
// @access  Private/Seller,Admin
const deleteProductImage = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  if (req.user.role === 'seller') {
    const seller = await getApprovedSellerOrThrow(req.user._id);
    if (product.seller.toString() !== seller._id.toString()) {
      throw new ApiError(403, 'You can only edit your own products');
    }
  }

  const target = product.images.find((img) => img.public_id === req.params.publicId);
  if (target) {
    await deleteImage(target.public_id);
    product.images = product.images.filter((img) => img.public_id !== req.params.publicId);
    await product.save();
  }

  sendSuccess(res, 200, 'Image removed', { product });
});

// @desc    Delete a product (owning seller or admin only)
// @route   DELETE /api/products/:id
// @access  Private/Seller,Admin
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  if (req.user.role === 'seller') {
    const seller = await getApprovedSellerOrThrow(req.user._id);
    if (product.seller.toString() !== seller._id.toString()) {
      throw new ApiError(403, 'You can only delete your own products');
    }
  }

  await Promise.all(product.images.map((img) => deleteImage(img.public_id)));
  await product.deleteOne();

  sendSuccess(res, 200, 'Product deleted successfully');
});

// @desc    Get products belonging to the logged-in seller (dashboard listing)
// @route   GET /api/products/seller/mine
// @access  Private/Seller
const getMyProducts = asyncHandler(async (req, res) => {
  const seller = await Seller.findOne({ user: req.user._id });
  if (!seller) throw new ApiError(404, 'Seller profile not found');

  const { page, limit, skip } = getPagination(req.query, 20);
  const filter = { seller: seller._id };
  if (req.query.status) filter.status = req.query.status;

  const [products, totalCount] = await Promise.all([
    Product.find(filter).populate('category', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Seller products fetched', {
    products,
    pagination: buildPaginationMeta(page, limit, totalCount),
  });
});

module.exports = {
  getProducts,
  getProductById,
  getBrands,
  createProduct,
  updateProduct,
  deleteProductImage,
  deleteProduct,
  getMyProducts,
};
