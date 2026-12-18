const express = require('express');
const {
  getDashboardStats,
  getAllUsers,
  updateUserRole,
  getAllBookings,
  getAllPayments,
  verifyTicket,
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/stats', getDashboardStats);
router.get('/users', getAllUsers);
router.put('/users/:id/role', updateUserRole);
router.get('/bookings', getAllBookings);
router.get('/payments', getAllPayments);
router.post('/verify-ticket', verifyTicket);

module.exports = router;
