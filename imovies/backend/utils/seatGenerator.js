const Seat = require('../models/Seat');

async function generateSeatsForScreen(screen) {
  const seatsToInsert = [];
  const basePrices = screen.basePrices || { standard: 180, premium: 350, vip: 500 };

  screen.rowsLayout.forEach((row, rowIndex) => {
    const price = basePrices[row.category] || basePrices.standard || 180;
    const prefix = row.rowLabel.includes('-') ? `${row.rowLabel}-` : row.rowLabel;
    for (let num = 1; num <= row.seatCount; num += 1) {
      seatsToInsert.push({
        screen: screen._id,
        rowLabel: row.rowLabel,
        seatNumber: num,
        seatCode: `${prefix}${num}`,
        category: row.category || 'standard',
        section: row.section || (row.rowLabel.startsWith('BAL') ? 'balcony' : 'lower'),
        price,
        position: {
          rowIndex,
          colIndex: num - 1,
        },
        isActive: true,
      });
    }
  });

  await Seat.deleteMany({ screen: screen._id });
  if (seatsToInsert.length > 0) {
    await Seat.insertMany(seatsToInsert);
  }
  screen.totalSeats = seatsToInsert.length;
  await screen.save();
  return seatsToInsert;
}

module.exports = { generateSeatsForScreen };
