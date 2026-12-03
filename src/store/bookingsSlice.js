import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import * as bookingsApi from "../services/firebase/bookings.js";

// Bookings of the signed-in passenger, kept in sync by a realtime subscription (DataSync).
const initialState = { items: [], status: "idle", error: null };

// the business operation: flight + seat (+ trip) → booking   (see services/firebase/bookings.js)
export const bookSeat = createAsyncThunk("bookings/book", async (input, { rejectWithValue }) => {
  try {
    const bookingId = await bookingsApi.bookSeat(input);
    return {
      bookingId,
      flightId: input.flight.id,
      flightNumber: input.flight.flightNumber,
      seat: input.seat,
      tripTitle: input.trip?.title ?? null,
      departure: input.flight.estimatedDeparture,
      destination: input.flight.destination,
      price: input.price,
      passenger: input.passenger,
      email: input.user.email,
    };
  } catch (err) {
    return rejectWithValue({ name: err.name, seat: err.seat, reason: err.reason, message: err.message });
  }
});
export const cancelBooking = createAsyncThunk("bookings/cancel", async ({ booking }) => {
  await bookingsApi.cancelBooking(booking);
  return booking;
});
export const checkIn = createAsyncThunk("bookings/checkIn", async ({ booking }) => {
  await bookingsApi.checkIn(booking);
  return booking;
});

const bookingsSlice = createSlice({
  name: "bookings",
  initialState,
  reducers: {
    bookingsLoading: (state) => {
      state.status = "loading";
    },
    bookingsReceived: (state, action) => {
      state.items = action.payload;
      state.status = "ready";
      state.error = null;
    },
    bookingsFailed: (state, action) => {
      state.status = "error";
      state.error = action.payload;
    },
    bookingsCleared: () => initialState,
  },
});

export const { bookingsLoading, bookingsReceived, bookingsFailed, bookingsCleared } = bookingsSlice.actions;
export default bookingsSlice.reducer;

export const selectBookings = (state) => state.bookings.items;
export const selectBookingsStatus = (state) => state.bookings.status;
export const selectActiveBookings = createSelector([selectBookings], (items) => items.filter((b) => b.status === "confirmed"));
export const selectBookingById = (id) => (state) => state.bookings.items.find((b) => b.id === id) ?? null;
