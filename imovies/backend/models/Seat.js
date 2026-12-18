const mongoose = require('mongoose');

const seatSchema = new mongoose.Schema(
  {
    screen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screen',
      required: true,
      index: true,
    },
    rowLabel: {
      type: String,
      required: true,
      trim: true,
    },
    seatNumber: {
      type: Number,
      required: true,
    },
    seatCode: {
      type: String,
      required: true,
      trim: true,
    },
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
    price: {
      type: Number,
      required: true,
    },
    position: {
      rowIndex: { type: Number, default: 0 },
      colIndex: { type: Number, default: 0 },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

seatSchema.index({ screen: 1, seatCode: 1 }, { unique: true });

module.exports = mongoose.model('Seat', seatSchema);
