const mongoose = require('mongoose');

const specificationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    value: { type: String, required: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
    },
    brand: {
      type: String,
      trim: true,
      default: 'Generic',
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true,
    },
    images: [
      {
        url: { type: String, required: true },
        public_id: { type: String, default: '' },
      },
    ],
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: 0,
    },
    discountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 90,
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
    },
    specifications: [specificationSchema],
    shipping: {
      weightKg: { type: Number, default: 0.5 },
      freeShipping: { type: Boolean, default: true },
      shippingCharge: { type: Number, default: 0 },
      estimatedDays: { type: Number, default: 5 },
    },
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    numSold: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['active', 'draft', 'blocked'],
      default: 'active',
    },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.virtual('finalPrice').get(function getFinalPrice() {
  const discount = (this.price * this.discountPercent) / 100;
  return Math.round((this.price - discount) * 100) / 100;
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

productSchema.index({ title: 'text', description: 'text', brand: 'text' });
productSchema.index({ category: 1, status: 1 });
productSchema.index({ seller: 1 });
productSchema.index({ price: 1 });
productSchema.index({ ratingAverage: -1 });

module.exports = mongoose.model('Product', productSchema);
