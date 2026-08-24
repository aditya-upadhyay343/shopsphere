const asyncHandler = require('express-async-handler');
const slugify = require('slugify');
const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { uploadImage, deleteImage } = require('../config/cloudinary');
const { bufferToDataUri } = require('../middleware/upload');

// @desc    List all active categories
// @route   GET /api/categories
// @access  Public
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 });
  sendSuccess(res, 200, 'Categories fetched', { categories });
});

// @desc    Get single category with product count
// @route   GET /api/categories/:idOrSlug
// @access  Public
const getCategory = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const category = await Category.findOne({
    $or: [{ slug: idOrSlug }, { _id: idOrSlug.match(/^[0-9a-fA-F]{24}$/) ? idOrSlug : null }],
  });
  if (!category) throw new ApiError(404, 'Category not found');

  const productCount = await Product.countDocuments({ category: category._id, status: 'active' });

  sendSuccess(res, 200, 'Category fetched', { category, productCount });
});

// @desc    Create category (admin only)
// @route   POST /api/categories
// @access  Private/Admin
const createCategory = asyncHandler(async (req, res) => {
  const { name, description, parent, displayOrder } = req.body;
  if (!name) throw new ApiError(422, 'Category name is required');

  const existing = await Category.findOne({ name: new RegExp(`^${name}$`, 'i') });
  if (existing) throw new ApiError(409, 'A category with this name already exists');

  let image = { url: '', public_id: '' };
  if (req.file) {
    const uploaded = await uploadImage(bufferToDataUri(req.file), 'shopsphere/categories');
    image = { url: uploaded.url, public_id: uploaded.public_id };
  }

  const category = await Category.create({
    name,
    slug: slugify(name, { lower: true, strict: true }),
    description,
    parent: parent || null,
    displayOrder: displayOrder || 0,
    image,
  });

  sendSuccess(res, 201, 'Category created', { category });
});

// @desc    Update category (admin only)
// @route   PUT /api/categories/:id
// @access  Private/Admin
const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');

  const { name, description, parent, displayOrder, isActive } = req.body;
  if (name) {
    category.name = name;
    category.slug = slugify(name, { lower: true, strict: true });
  }
  if (description !== undefined) category.description = description;
  if (parent !== undefined) category.parent = parent || null;
  if (displayOrder !== undefined) category.displayOrder = displayOrder;
  if (isActive !== undefined) category.isActive = isActive;

  if (req.file) {
    if (category.image?.public_id) await deleteImage(category.image.public_id);
    const uploaded = await uploadImage(bufferToDataUri(req.file), 'shopsphere/categories');
    category.image = { url: uploaded.url, public_id: uploaded.public_id };
  }

  await category.save();
  sendSuccess(res, 200, 'Category updated', { category });
});

// @desc    Delete category (admin only) - blocked if products still reference it
// @route   DELETE /api/categories/:id
// @access  Private/Admin
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');

  const productCount = await Product.countDocuments({ category: category._id });
  if (productCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete category with ${productCount} product(s) attached. Reassign or remove those products first.`
    );
  }

  if (category.image?.public_id) await deleteImage(category.image.public_id);
  await category.deleteOne();

  sendSuccess(res, 200, 'Category deleted');
});

module.exports = { getCategories, getCategory, createCategory, updateCategory, deleteCategory };
