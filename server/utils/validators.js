const validator = require('validator');

const isNonEmptyString = (val) => typeof val === 'string' && val.trim().length > 0;

const validateRegisterBody = (body) => {
  const errors = [];
  if (!isNonEmptyString(body.name)) errors.push('Name is required');
  if (!isNonEmptyString(body.email) || !validator.isEmail(body.email)) {
    errors.push('A valid email is required');
  }
  if (!isNonEmptyString(body.password) || body.password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }
  if (body.role && !['customer', 'seller'].includes(body.role)) {
    errors.push('Role must be customer or seller');
  }
  return errors;
};

const validateLoginBody = (body) => {
  const errors = [];
  if (!isNonEmptyString(body.email)) errors.push('Email is required');
  if (!isNonEmptyString(body.password)) errors.push('Password is required');
  return errors;
};

const validateProductBody = (body) => {
  const errors = [];
  if (!isNonEmptyString(body.title)) errors.push('Product title is required');
  if (!isNonEmptyString(body.description)) errors.push('Product description is required');
  if (!isNonEmptyString(body.category)) errors.push('Category is required');
  if (body.price === undefined || Number(body.price) <= 0) {
    errors.push('Price must be a positive number');
  }
  if (body.stock === undefined || Number(body.stock) < 0) {
    errors.push('Stock must be zero or a positive number');
  }
  if (
    body.discountPercent !== undefined &&
    (Number(body.discountPercent) < 0 || Number(body.discountPercent) > 90)
  ) {
    errors.push('Discount percent must be between 0 and 90');
  }
  return errors;
};

const validateAddressBody = (body) => {
  const errors = [];
  if (!isNonEmptyString(body.fullName)) errors.push('Full name is required');
  if (!isNonEmptyString(body.phone)) errors.push('Phone is required');
  if (!isNonEmptyString(body.line1)) errors.push('Address line 1 is required');
  if (!isNonEmptyString(body.city)) errors.push('City is required');
  if (!isNonEmptyString(body.state)) errors.push('State is required');
  if (!isNonEmptyString(body.pincode)) errors.push('Pincode is required');
  return errors;
};

const validateReviewBody = (body) => {
  const errors = [];
  const rating = Number(body.rating);
  if (!rating || rating < 1 || rating > 5) errors.push('Rating must be between 1 and 5');
  if (!isNonEmptyString(body.comment)) errors.push('Review comment is required');
  return errors;
};

const validateCouponBody = (body) => {
  const errors = [];
  if (!isNonEmptyString(body.code)) errors.push('Coupon code is required');
  if (!['percent', 'flat'].includes(body.discountType)) {
    errors.push('Discount type must be percent or flat');
  }
  if (body.discountValue === undefined || Number(body.discountValue) <= 0) {
    errors.push('Discount value must be positive');
  }
  if (!body.expiresAt || Number.isNaN(new Date(body.expiresAt).getTime())) {
    errors.push('A valid expiry date is required');
  }
  return errors;
};

module.exports = {
  validateRegisterBody,
  validateLoginBody,
  validateProductBody,
  validateAddressBody,
  validateReviewBody,
  validateCouponBody,
};
