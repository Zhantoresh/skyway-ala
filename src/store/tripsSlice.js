import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import * as tripsApi from "../services/firebase/trips.js";

/**
 * Trips of the signed-in passenger (as organizer, companion or viewer).
 * Items arrive from a realtime Firestore subscription (DataSync → tripsReceived), so a change made
 * by another member appears without reloading. The thunks below only send changes.
 */
const initialState = { items: [], status: "idle", error: null };

export const createTrip = createAsyncThunk("trips/create", ({ user, values }) => tripsApi.createTrip(user, values));
export const updateTrip = createAsyncThunk("trips/update", ({ tripId, values }) => tripsApi.updateTrip(tripId, values));
export const deleteTrip = createAsyncThunk("trips/delete", async ({ tripId }) => {
  await tripsApi.deleteTrip(tripId);
  return tripId;
});
export const moveTrip = createAsyncThunk("trips/move", ({ tripId, startDate, endDate }) => tripsApi.moveTrip(tripId, startDate, endDate));

const tripsSlice = createSlice({
  name: "trips",
  initialState,
  reducers: {
    tripsLoading: (state) => {
      state.status = "loading";
    },
    tripsReceived: (state, action) => {
      state.items = action.payload;
      state.status = "ready";
      state.error = null;
    },
    tripsFailed: (state, action) => {
      state.status = "error";
      state.error = action.payload;
    },
    tripsCleared: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(deleteTrip.fulfilled, (state, action) => {
        state.items = state.items.filter((trip) => trip.id !== action.payload);
      })
      // optimistic move in the calendar
      .addCase(moveTrip.pending, (state, action) => {
        const trip = state.items.find((item) => item.id === action.meta.arg.tripId);
        if (trip) Object.assign(trip, { startDate: action.meta.arg.startDate, endDate: action.meta.arg.endDate });
      });
  },
});

export const { tripsLoading, tripsReceived, tripsFailed, tripsCleared } = tripsSlice.actions;
export default tripsSlice.reducer;

export const selectTrips = (state) => state.trips.items;
export const selectTripsStatus = (state) => state.trips.status;
export const selectTripById = (id) => (state) => state.trips.items.find((trip) => trip.id === id) ?? null;
export const selectUpcomingTrips = createSelector([selectTrips], (trips) => {
  const today = new Date().toISOString().slice(0, 10);
  return trips.filter((trip) => trip.endDate >= today && trip.status !== "cancelled");
});
