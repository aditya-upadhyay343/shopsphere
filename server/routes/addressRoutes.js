const express = require('express');
const {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
} = require('../controllers/addressController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { validateAddressBody } = require('../utils/validators');

const router = express.Router();

router.use(protect);

router.get('/', getAddresses);
router.post('/', validate(validateAddressBody), createAddress);
router.put('/:id', updateAddress);
router.delete('/:id', deleteAddress);

module.exports = router;
