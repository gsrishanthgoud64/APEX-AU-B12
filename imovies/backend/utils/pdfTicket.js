const PDFDocument = require('pdfkit');

function buildBookingPdfBuffer(booking) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Dark Header Banner
      doc.rect(0, 0, doc.page.width, 110).fill('#05070D');
      doc.fillColor('#318BFF').fontSize(26).font('Helvetica-Bold').text('IMOVIES', 40, 32);
      doc
        .fillColor('#A6B0C3')
        .fontSize(10)
        .font('Helvetica')
        .text('YOUR CINEMA. YOUR EXPERIENCE.  •  OFFICIAL DIGITAL TICKET', 40, 66);

      doc
        .roundedRect(doc.page.width - 170, 34, 130, 34, 8)
        .fill('#176BFF');
      doc
        .fillColor('#FFFFFF')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text((booking.bookingStatus || 'CONFIRMED').toUpperCase(), doc.page.width - 170, 46, {
          width: 130,
          align: 'center',
        });

      // Booking Code & Movie Title
      let y = 135;
      doc.fillColor('#0B1426').fontSize(20).font('Helvetica-Bold').text(booking.movie?.title || 'Movie', 40, y);
      y += 28;
      doc
        .fillColor('#176BFF')
        .fontSize(12)
        .font('Helvetica-Bold')
        .text(`Booking ID: ${booking.bookingCode}`, 40, y);

      y += 26;
      doc.moveTo(40, y).lineTo(doc.page.width - 40, y).strokeColor('#CBD5E1').stroke();
      y += 18;

      // Left Details Column
      const details = [
        ['Theatre', booking.theatre?.name || 'IMOVIES Partner Cinema'],
        ['Address', `${booking.theatre?.address || ''}, ${booking.theatre?.city || ''}`],
        ['Screen', `${booking.screen?.name || 'Screen 1'} (${booking.screen?.screenType || 'Dolby Atmos'})`],
        ['Show Date', booking.show?.showDate || '-'],
        ['Show Time', booking.show?.showTime || '-'],
        ['Language / Format', `${booking.movie?.language || 'Telugu'} • ${booking.show?.format || '3D'}`],
      ];

      let detailY = y;
      details.forEach(([label, val]) => {
        doc.fillColor('#64748B').fontSize(10).font('Helvetica-Bold').text(label.toUpperCase(), 40, detailY);
        doc.fillColor('#0F172A').fontSize(11).font('Helvetica').text(String(val), 150, detailY, { width: 220 });
        detailY += 22;
      });

      // QR Code on Right
      if (booking.qrCodeDataUrl && booking.qrCodeDataUrl.startsWith('data:image/png;base64,')) {
        const base64 = booking.qrCodeDataUrl.split(',')[1];
        const imgBuf = Buffer.from(base64, 'base64');
        doc.roundedRect(doc.page.width - 210, y, 165, 195, 10).lineWidth(1).strokeColor('#94A3B8').stroke();
        doc.image(imgBuf, doc.page.width - 195, y + 12, { width: 135, height: 135 });
        doc
          .fillColor('#0F172A')
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('SCAN AT CINEMA ENTRY', doc.page.width - 210, y + 160, { width: 165, align: 'center' });
      }

      y = Math.max(detailY, y + 210) + 12;
      doc.moveTo(40, y).lineTo(doc.page.width - 40, y).strokeColor('#CBD5E1').stroke();
      y += 18;

      // Seats Section
      doc.fillColor('#0B1426').fontSize(13).font('Helvetica-Bold').text('Reserved Seats', 40, y);
      y += 20;

      (booking.seats || []).forEach((s) => {
        const tierLabel =
          s.section === 'balcony'
            ? 'Balcony (Premium)'
            : s.category === 'vip'
            ? 'VIP Gold'
            : s.category === 'premium'
            ? 'Premium'
            : 'Standard';
        doc
          .fillColor('#0F172A')
          .fontSize(11)
          .font('Helvetica')
          .text(`• Seat ${s.seatCode}  —  ${tierLabel}`, 48, y);
        doc.text(`INR Rs. ${s.price}`, doc.page.width - 150, y, { width: 110, align: 'right' });
        y += 18;
      });

      y += 12;
      doc.moveTo(40, y).lineTo(doc.page.width - 40, y).strokeColor('#CBD5E1').stroke();
      y += 16;

      // Payment Summary (INR)
      doc.fillColor('#0B1426').fontSize(13).font('Helvetica-Bold').text('Payment Summary (INR)', 40, y);
      y += 20;

      const fareRows = [
        ['Ticket Subtotal', `Rs. ${booking.ticketSubtotal}`],
        ['Convenience Fee', `Rs. ${booking.convenienceFee}`],
        ['Taxes (18% GST)', `Rs. ${booking.taxes}`],
      ];
      fareRows.forEach(([label, val]) => {
        doc.fillColor('#475569').fontSize(11).font('Helvetica').text(label, 48, y);
        doc.text(val, doc.page.width - 150, y, { width: 110, align: 'right' });
        y += 18;
      });

      y += 6;
      doc.rect(40, y, doc.page.width - 80, 34).fill('#EFF6FF');
      doc.fillColor('#176BFF').fontSize(13).font('Helvetica-Bold').text('Total Paid (INR)', 52, y + 10);
      doc.text(`Rs. ${booking.totalAmount}`, doc.page.width - 160, y + 10, { width: 110, align: 'right' });

      y += 54;
      doc
        .fillColor('#64748B')
        .fontSize(9)
        .font('Helvetica')
        .text(
          'Please carry a valid ID if required. Tickets booked via IMOVIES are verified digitally via the QR checksum above.',
          40,
          y,
          { width: doc.page.width - 80 }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { buildBookingPdfBuffer };
