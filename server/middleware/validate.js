const ApiError = require('../utils/ApiError');

/**
 * Generic validation middleware factory.
 * Pass a function that receives req.body and returns an array of error strings
 * (empty array = valid). Keeps validation dependency-free and easy to read.
 *
 * Usage: router.post('/register', validate(validateRegisterBody), controller)
 */
const validate = (validatorFn) => (req, res, next) => {
  const errors = validatorFn(req.body || {}) || [];
  if (errors.length > 0) {
    throw new ApiError(422, errors.join('. '));
  }
  next();
};

module.exports = validate;
