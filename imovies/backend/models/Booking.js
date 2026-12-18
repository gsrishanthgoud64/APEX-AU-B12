const mongoose = require('mongoose');

const bookingSeatSchema = new mongoose.Schema(
  {
    seatCode: { type: String, required: true },
    rowLabel: { type: String, required: true },
    seatNumber: { type: Number, required: true },
    category: {
      type: String,
      enum: ['standard', 'premium', 'vip'],
      required: true,
    },
    section: {
      type: String,
      enum: ['lower', 'balcony', 'vip'],
      default: 'lower',
    },
    price: { type: Number, required: true },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    show: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Show',
      required: true,
    },
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true,
    },
    theatre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theatre',
      required: true,
    },
    screen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screen',
      required: true,
    },
    seats: {
      type: [bookingSeatSchema],
      required: true,
    },
    ticketSubtotal: { type: Number, required: true },
    convenienceFee: { type: Number, required: true },
    taxes: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    lockToken: { type: String, default: '' },
    lockExpiresAt: { type: Date },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    bookingStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'expired'],
      default: 'pending',
    },
    qrCodeDataUrl: { type: String, default: '' },
    qrPayload: { type: String, default: '' },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
