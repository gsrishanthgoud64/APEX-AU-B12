const mongoose = require('mongoose');

const rowLayoutSchema = new mongoose.Schema(
  {
    rowLabel: { type: String, required: true },
    seatCount: { type: Number, required: true, min: 1, max: 30 },
    category: {
      type: String,
      enum: ['standard', 'premium', 'vip'],
      default: 'standard',
    },
    section: {
      type: String,
      enum: ['lower', 'balcony', 'vip'],
      default: 'lower',
    },
    aisleAfter: [{ type: Number }],
  },
  { _id: false }
);

const screenSchema = new mongoose.Schema(
  {
    theatre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theatre',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Screen name is required'],
      trim: true,
    },
    screenType: {
      type: String,
      enum: ['Standard', 'Dolby Atmos', 'IMAX', '4DX', '3D Laser'],
      default: 'Dolby Atmos',
    },
    rowsLayout: {
      type: [rowLayoutSchema],
      default: () => [
        { rowLabel: 'A', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
        { rowLabel: 'B', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
        { rowLabel: 'C', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
        { rowLabel: 'D', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
        { rowLabel: 'E', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
        { rowLabel: 'F', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15] },
        { rowLabel: 'G', seatCount: 20, category: 'premium', section: 'lower', aisleAfter: [5, 15] },
        { rowLabel: 'H', seatCount: 20, category: 'premium', section: 'lower', aisleAfter: [5, 15] },
        { rowLabel: 'I', seatCount: 18, category: 'vip', section: 'vip', aisleAfter: [4, 14] },
        { rowLabel: 'J', seatCount: 18, category: 'vip', section: 'vip', aisleAfter: [4, 14] },
        { rowLabel: 'BAL-A', seatCount: 20, category: 'premium', section: 'balcony', aisleAfter: [5, 15] },
        { rowLabel: 'BAL-B', seatCount: 20, category: 'premium', section: 'balcony', aisleAfter: [5, 15] },
        { rowLabel: 'BAL-C', seatCount: 20, category: 'premium', section: 'balcony', aisleAfter: [5, 15] },
      ],
    },
    basePrices: {
      standard: { type: Number, default: 180 },
      premium: { type: Number, default: 350 },
      vip: { type: Number, default: 500 },
    },
    totalSeats: {
      type: Number,
      default: 256,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Screen', screenSchema);
