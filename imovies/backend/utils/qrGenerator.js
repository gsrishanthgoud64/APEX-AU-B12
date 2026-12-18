const crypto = require('crypto');
const QRCode = require('qrcode');
const env = require('../config/env');

async function generateTicketQR({ bookingCode, showId, movieTitle, theatreName, showDate, showTime, seats }) {
  const seatList = seats.map((s) => s.seatCode).join(',');
  const rawString = `${bookingCode}|${showId}|${seatList}`;
  const checksum = crypto
    .createHmac('sha256', env.jwtSecret)
    .update(rawString)
    .digest('hex')
    .slice(0, 16);

  const payloadObject = {
    issuer: 'IMOVIES',
    bookingCode,
    showId: String(showId),
    movie: movieTitle,
    theatre: theatreName,
    date: showDate,
    time: showTime,
    seats: seats.map((s) => s.seatCode),
    checksum,
  };

  const qrPayload = JSON.stringify(payloadObject);
  const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 320,
    margin: 2,
    color: {
      dark: '#05070D',
      light: '#FFFFFF',
    },
  });

  return { qrPayload, qrCodeDataUrl };
}

module.exports = { generateTicketQR };
