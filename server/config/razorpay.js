const Razorpay = require('razorpay');

const isRazorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

let instance = null;

if (isRazorpayConfigured()) {
  instance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
} else {
  console.warn(
    'Razorpay credentials not found. Payments will run in DEMO MODE ' +
      '(orders are auto-marked as paid without a real gateway). ' +
      'Add RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET to server/.env to enable real payments.'
  );
}

module.exports = { razorpay: instance, isRazorpayConfigured };
