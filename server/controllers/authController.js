const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Seller = require('../models/Seller');
const ApiError = require('../utils/ApiError');
const { generateToken, setTokenCookie } = require('../utils/generateToken');
const { sendSuccess } = require('../utils/apiResponse');

// @desc    Register a new user (customer or seller)
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role, storeName } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const finalRole = role === 'seller' ? 'seller' : 'customer';

  if (finalRole === 'seller' && !storeName) {
    throw new ApiError(422, 'Store name is required to register as a seller');
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    phone,
    role: finalRole,
  });

  if (finalRole === 'seller') {
    const storeSlug = `${storeName}-${user._id.toString().slice(-5)}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const seller = await Seller.create({
      user: user._id,
      storeName,
      storeSlug,
      approvalStatus: 'pending',
    });

    user.sellerProfile = seller._id;
    await user.save();
  }

  const token = generateToken(user._id, user.role);
  setTokenCookie(res, token);

  sendSuccess(res, 201, 'Registration successful', {
    token,
    user: user.toSafeObject(),
    ...(finalRole === 'seller'
      ? { sellerNote: 'Your seller account is pending admin approval before you can list products.' }
      : {}),
  });
});

// @desc    Login
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'This account has been deactivated. Contact support.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = generateToken(user._id, user.role);
  setTokenCookie(res, token);

  sendSuccess(res, 200, 'Login successful', {
    token,
    user: user.toSafeObject(),
  });
});

// @desc    Logout
// @route   POST /api/auth/logout
// @access  Private
const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token');
  sendSuccess(res, 200, 'Logged out successfully');
});

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  let user = req.user.toSafeObject();
  if (req.user.role === 'seller' && req.user.sellerProfile) {
    const seller = await Seller.findById(req.user.sellerProfile);
    user = { ...user, seller };
  }
  sendSuccess(res, 200, 'Current user fetched', { user });
});

// @desc    Update own profile (name, phone, avatar)
// @route   PUT /api/auth/me
// @access  Private
const updateMe = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name) req.user.name = name;
  if (phone) req.user.phone = phone;
  await req.user.save();
  sendSuccess(res, 200, 'Profile updated', { user: req.user.toSafeObject() });
});

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    throw new ApiError(422, 'Current password and a new password (min 6 chars) are required');
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  sendSuccess(res, 200, 'Password changed successfully');
});

module.exports = { register, login, logout, getMe, updateMe, changePassword };
