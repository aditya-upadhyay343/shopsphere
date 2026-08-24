const mongoose = require('mongoose');

const sellerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    storeName: {
      type: String,
      required: [true, 'Store name is required'],
      trim: true,
      maxlength: 100,
    },
    storeSlug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    storeDescription: {
      type: String,
      maxlength: 1000,
      default: '',
    },
    logo: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
    },
    gstNumber: {
      type: String,
      trim: true,
    },
    businessAddress: {
      line1: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: 'India' },
    },
    bankDetails: {
      accountHolderName: String,
      accountNumber: String,
      ifscCode: String,
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
    },
    rejectionReason: String,
    commissionPercent: {
      type: Number,
      default: () => Number(process.env.DEFAULT_COMMISSION_PERCENT || 10),
      min: 0,
      max: 100,
    },
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    totalSales: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
  },
  { timestamps: true }
);

sellerSchema.index({ storeName: 'text', storeDescription: 'text' });

module.exports = mongoose.model('Seller', sellerSchema);
