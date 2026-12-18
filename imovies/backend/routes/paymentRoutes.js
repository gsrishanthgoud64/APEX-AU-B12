const express = require('express');
const {
  createPaymentOrder,
  verifyPayment,
  getMyPayments,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/create', protect, createPaymentOrder);
router.post('/verify', protect, verifyPayment);
router.get('/my', protect, getMyPayments);

module.exports = router;
