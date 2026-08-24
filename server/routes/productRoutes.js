const express = require('express');
const {
  getProducts,
  getProductById,
  getBrands,
  createProduct,
  updateProduct,
  deleteProductImage,
  deleteProduct,
  getMyProducts,
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const validate = require('../middleware/validate');
const { validateProductBody } = require('../utils/validators');

const router = express.Router();

router.get('/', getProducts);
router.get('/meta/brands', getBrands);
router.get('/seller/mine', protect, authorize('seller'), getMyProducts);
router.get('/:id', getProductById);

router.post(
  '/',
  protect,
  authorize('seller'),
  upload.array('images', 8),
  validate(validateProductBody),
  createProduct
);
router.put('/:id', protect, authorize('seller', 'admin'), upload.array('images', 8), updateProduct);
router.delete('/:id/images/:publicId', protect, authorize('seller', 'admin'), deleteProductImage);
router.delete('/:id', protect, authorize('seller', 'admin'), deleteProduct);

module.exports = router;
