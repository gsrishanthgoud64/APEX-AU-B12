import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, Printer, ArrowRight } from 'lucide-react';
import api, { downloadTicketPdf } from '../services/api';
import TicketQRCard from '../components/TicketQRCard';

export default function BookingConfirmationPage() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    api
      .get(`/bookings/${bookingId}`)
      .then(({ data }) => setBooking(data.booking))
      .finally(() => setLoading(false));
  }, [bookingId]);

  async function handleDownloadPdf() {
    if (!booking) return;
    setDownloading(true);
    try {
      await downloadTicketPdf(booking._id, booking.bookingCode);
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingBlock: 40 }}>
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <h1 className="section-title">Your IMOVIES Digital Ticket Is Ready!</h1>
        <p className="section-subtitle">
          Present this QR code at the theatre entrance or download your official PDF ticket below.
        </p>
      </div>

      <TicketQRCard booking={booking} />

      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 26, flexWrap: 'wrap' }}>
        <button type="button" onClick={handleDownloadPdf} disabled={downloading} className="btn btn-primary">
          <Download size={16} /> {downloading ? 'Generating PDF...' : 'Download PDF Ticket'}
        </button>
        <button type="button" onClick={() => window.print()} className="btn btn-secondary">
          <Printer size={16} /> Print Ticket
        </button>
        <Link to="/dashboard" className="btn btn-secondary">
          Go to Booking History <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
