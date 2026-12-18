const mongoose = require('mongoose');

const bookedSeatSchema = new mongoose.Schema(
  {
    seatCode: { type: String, required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const lockedSeatSchema = new mongoose.Schema(
  {
    seatCode: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lockToken: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { _id: false }
);

const showSchema = new mongoose.Schema(
  {
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true,
      index: true,
    },
    theatre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theatre',
      required: true,
      index: true,
    },
    screen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screen',
      required: true,
    },
    showDate: {
      // YYYY-MM-DD
      type: String,
      required: true,
      index: true,
    },
    showTime: {
      // e.g. "18:30" or "06:30 PM"
      type: String,
      required: true,
    },
    language: {
      type: String,
      default: 'Telugu',
    },
    format: {
      type: String,
      default: '2D',
    },
    pricing: {
      standard: { type: Number, default: 200 },
      premium: { type: Number, default: 320 },
      vip: { type: Number, default: 480 },
    },
    bookedSeats: [bookedSeatSchema],
    lockedSeats: [lockedSeatSchema],
    status: {
      type: String,
      enum: ['scheduled', 'cancelled', 'completed'],
      default: 'scheduled',
    },
  },
  { timestamps: true }
);

showSchema.index({ movie: 1, theatre: 1, showDate: 1 });

module.exports = mongoose.model('Show', showSchema);
