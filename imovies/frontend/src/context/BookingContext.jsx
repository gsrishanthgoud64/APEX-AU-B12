import React, { createContext, useContext, useState } from 'react';

const BookingContext = createContext(null);

export function BookingProvider({ children }) {
  const [activeBooking, setActiveBooking] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);

  function clearBookingDraft() {
    setSelectedSeats([]);
    setActiveBooking(null);
  }

  return (
    <BookingContext.Provider
      value={{
        activeBooking,
        setActiveBooking,
        selectedSeats,
        setSelectedSeats,
        clearBookingDraft,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBookingContext() {
  return useContext(BookingContext);
}
