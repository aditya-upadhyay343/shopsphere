require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const Seller = require('../models/Seller');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');

const CATEGORY_DATA = [
  { name: 'Electronics', description: 'Gadgets, devices and electronic accessories' },
  { name: 'Mobiles', description: 'Smartphones and mobile accessories' },
  { name: 'Laptops', description: 'Laptops and computer accessories' },
  { name: 'Fashion', description: 'Clothing and fashion accessories' },
  { name: 'Home & Kitchen', description: 'Home essentials and kitchen appliances' },
  { name: 'Furniture', description: 'Furniture for every room' },
  { name: 'Beauty', description: 'Beauty and personal care products' },
  { name: 'Sports', description: 'Sports and fitness equipment' },
  { name: 'Books', description: 'Books across all genres' },
  { name: 'Toys', description: 'Toys and games for children' },
];

const BRANDS = ['Zenith', 'Nordica', 'Vantra', 'Kelvex', 'Orenza', 'Bluepeak', 'Solace', 'Marvexo'];

const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const PRODUCT_TEMPLATES = {
  Electronics: [
    'Wireless Bluetooth Earbuds',
    'Smart Fitness Watch',
    'Portable Bluetooth Speaker',
    'Noise Cancelling Headphones',
    '4K Action Camera',
    'Power Bank 20000mAh',
  ],
  Mobiles: [
    '6.5-inch AMOLED Smartphone',
    'Budget 5G Smartphone',
    'Rugged Outdoor Phone',
    'Mobile Fast Charger 65W',
    'Tempered Glass Screen Protector',
  ],
  Laptops: [
    '15.6-inch Business Laptop',
    'Ultralight Student Laptop',
    'Gaming Laptop 16GB RAM',
    'Wireless Mouse and Keyboard Combo',
    'Laptop Backpack Waterproof',
  ],
  Fashion: [
    "Men's Cotton Casual Shirt",
    "Women's Floral Summer Dress",
    'Unisex Denim Jacket',
    'Running Shoes Lightweight',
    'Leather Analog Wristwatch',
  ],
  'Home & Kitchen': [
    'Non-Stick Cookware Set',
    'Electric Kettle 1.8L',
    'Air Fryer 4L Digital',
    'Memory Foam Pillow Set',
    'Stainless Steel Water Bottle',
  ],
  Furniture: [
    'Ergonomic Office Chair',
    'Wooden Study Table',
    '3-Seater Fabric Sofa',
    'Bookshelf 5-Tier',
    'Folding Bed Table',
  ],
  Beauty: [
    'Vitamin C Face Serum',
    'Herbal Shampoo 500ml',
    'Matte Lipstick Set',
    'Electric Hair Trimmer',
    'Sunscreen SPF 50',
  ],
  Sports: [
    'Yoga Mat Anti-Slip',
    'Adjustable Dumbbell Set',
    'Badminton Racket Pair',
    'Cycling Helmet',
    'Resistance Band Set',
  ],
  Books: [
    'The Art of Clean Code (Paperback)',
    'Modern Web Development Guide',
    'Mystery Thriller Novel',
    'Personal Finance Basics',
    'Illustrated History Atlas',
  ],
  Toys: [
    'Building Blocks Set 200pc',
    'Remote Control Car',
    'Educational Puzzle Board',
    'Soft Plush Teddy Bear',
    'Kids Art & Craft Kit',
  ],
};

const seed = async () => {
  await connectDB();
  console.log('Connected. Wiping existing demo-relevant collections...');

  await Promise.all([
    User.deleteMany({}),
    Seller.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Coupon.deleteMany({}),
  ]);

  // ---------- ADMIN ----------
  const admin = await User.create({
    name: 'ShopSphere Admin',
    email: 'admin@shopsphere.test',
    password: 'Admin@123',
    role: 'admin',
    phone: '9999900000',
  });

  // ---------- CATEGORIES ----------
  const categories = await Category.insertMany(
    CATEGORY_DATA.map((c, idx) => ({
      name: c.name,
      slug: c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      description: c.description,
      displayOrder: idx,
    }))
  );
  console.log(`Created ${categories.length} categories`);

  // ---------- SELLERS ----------
  const sellerSeeds = [
    { name: 'Rahul Verma', email: 'seller1@shopsphere.test', storeName: 'Verma Electronics Hub' },
    { name: 'Priya Nair', email: 'seller2@shopsphere.test', storeName: 'UrbanStyle Fashion' },
    { name: 'Amit Shah', email: 'seller3@shopsphere.test', storeName: 'HomeComfort Essentials' },
    { name: 'Neha Kapoor', email: 'seller4@shopsphere.test', storeName: 'Pending Seller Store' }, // stays pending, to demo approval flow
  ];

  const sellers = [];
  for (let i = 0; i < sellerSeeds.length; i++) {
    const s = sellerSeeds[i];
    const user = await User.create({
      name: s.name,
      email: s.email,
      password: 'Seller@123',
      role: 'seller',
      phone: `98765${String(10000 + i)}`,
    });

    const seller = await Seller.create({
      user: user._id,
      storeName: s.storeName,
      storeSlug: `${s.storeName}-${user._id.toString().slice(-5)}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, ''),
      storeDescription: `${s.storeName} — trusted marketplace seller on ShopSphere.`,
      approvalStatus: i === sellerSeeds.length - 1 ? 'pending' : 'approved', // last one stays pending
      commissionPercent: 10,
      businessAddress: {
        line1: '123 Market Street',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560001',
        country: 'India',
      },
    });

    user.sellerProfile = seller._id;
    await user.save();
    sellers.push(seller);
  }
  console.log(`Created ${sellers.length} sellers (1 pending approval)`);

  // ---------- CUSTOMERS ----------
  const customerSeeds = [
    { name: 'Ananya Singh', email: 'customer1@shopsphere.test' },
    { name: 'Vikram Rao', email: 'customer2@shopsphere.test' },
  ];
  const customers = [];
  for (let i = 0; i < customerSeeds.length; i++) {
    const c = customerSeeds[i];
    const user = await User.create({
      name: c.name,
      email: c.email,
      password: 'Customer@123',
      role: 'customer',
      phone: `91234${String(50000 + i)}`,
    });
    customers.push(user);
  }
  console.log(`Created ${customers.length} customers`);

  // ---------- PRODUCTS ----------
  // Distribute products across the 3 approved sellers only
  const approvedSellers = sellers.filter((s) => s.approvalStatus === 'approved');
  let productCount = 0;

  for (const category of categories) {
    const templates = PRODUCT_TEMPLATES[category.name] || [];
    for (const title of templates) {
      const seller = approvedSellers[productCount % approvedSellers.length];
      const price = randomBetween(499, 24999);
      const discountPercent = randomBetween(0, 40);
      const brand = BRANDS[randomBetween(0, BRANDS.length - 1)];

      await Product.create({
        title,
        slug: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now().toString(
          36
        )}${productCount}`,
        description: `${title} — a high quality product from ${brand}. Designed for everyday reliability and great value. Perfect for ${category.name.toLowerCase()} shoppers looking for a dependable choice.`,
        brand,
        category: category._id,
        seller: seller._id,
        images: [
          { url: `https://picsum.photos/seed/shopsphere${productCount}a/800/800`, public_id: `demo_${productCount}a` },
          { url: `https://picsum.photos/seed/shopsphere${productCount}b/800/800`, public_id: `demo_${productCount}b` },
        ],
        price,
        discountPercent,
        stock: randomBetween(0, 120),
        lowStockThreshold: 5,
        specifications: [
          { key: 'Brand', value: brand },
          { key: 'Warranty', value: '1 Year' },
          { key: 'Country of Origin', value: 'India' },
        ],
        shipping: {
          weightKg: Math.round(Math.random() * 3 * 10) / 10,
          freeShipping: Math.random() > 0.3,
          shippingCharge: Math.random() > 0.3 ? 0 : randomBetween(29, 99),
          estimatedDays: randomBetween(2, 7),
        },
        ratingAverage: Math.round((3 + Math.random() * 2) * 10) / 10,
        ratingCount: randomBetween(3, 250),
        numSold: randomBetween(0, 500),
        status: 'active',
        isFeatured: Math.random() > 0.75,
      });
      productCount += 1;
    }
  }
  console.log(`Created ${productCount} products`);

  // ---------- COUPONS ----------
  await Coupon.insertMany([
    {
      code: 'WELCOME10',
      description: '10% off on your first order',
      discountType: 'percent',
      discountValue: 10,
      maxDiscountAmount: 500,
      minOrderAmount: 499,
      usageLimit: null,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
    {
      code: 'FLAT200',
      description: 'Flat ₹200 off on orders above ₹1999',
      discountType: 'flat',
      discountValue: 200,
      minOrderAmount: 1999,
      usageLimit: 1000,
      expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    },
  ]);
  console.log('Created 2 platform coupons');

  console.log('\n===================================================');
  console.log('  ShopSphere seed complete! Demo credentials:');
  console.log('===================================================');
  console.log('  ADMIN     admin@shopsphere.test / Admin@123');
  console.log('  SELLER 1  seller1@shopsphere.test / Seller@123  (approved)');
  console.log('  SELLER 2  seller2@shopsphere.test / Seller@123  (approved)');
  console.log('  SELLER 3  seller3@shopsphere.test / Seller@123  (approved)');
  console.log('  SELLER 4  seller4@shopsphere.test / Seller@123  (pending approval - use to demo admin approval)');
  console.log('  CUSTOMER  customer1@shopsphere.test / Customer@123');
  console.log('  CUSTOMER  customer2@shopsphere.test / Customer@123');
  console.log('===================================================\n');

  await mongoose.connection.close();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
