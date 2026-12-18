const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');

function isRazorpayConfigured() {
  return Boolean(
    env.razorpayKeyId &&
      env.razorpayKeySecret &&
      !env.razorpayKeyId.includes('your_key_id')
  );
}

function getRazorpayClient() {
  if (!isRazorpayConfigured()) {
    const err = new Error(
      'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }
  return new Razorpay({
    key_id: env.razorpayKeyId,
    key_secret: env.razorpayKeySecret,
  });
}

function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  if (!env.razorpayKeySecret) return false;
  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(body)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(signature || ''), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

module.exports = {
  isRazorpayConfigured,
  getRazorpayClient,
  verifyRazorpaySignature,
};
