import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { addFavorite, removeFavorite } from "../services/firebase/favorites.js";

/**
 * Saved flights ("watch list").
 *   guest  → ids in localStorage (key favorites:guest), saved by listeners.js
 *   signed → users/{uid}/favorites in Firestore, kept in sync by a realtime subscription (DataSync)
 */
const initialState = { owner: null, ids: [], status: "ready", error: null };

// `adding` is decided by the caller from the state BEFORE the click (the pending reducer changes it at once)
export const toggleFavorite = createAsyncThunk("favorites/toggle", async ({ flight, adding }, { getState }) => {
  const { owner } = getState().favorites;
  if (owner) {
    if (adding) await addFavorite(owner, flight);
    else await removeFavorite(owner, flight.id);
  }
  return { id: flight.id, adding };
});

const favoritesSlice = createSlice({
  name: "favorites",
  initialState,
  reducers: {
    favoritesSwitched: (_state, action) => ({ ...initialState, ...action.payload }),
    favoritesReceived: (state, action) => {
      state.ids = action.payload;
      state.status = "ready";
      state.error = null;
    },
    favoritesFailed: (state, action) => {
      state.status = "error";
      state.error = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // optimistic: the star changes at once, and is put back if saving fails
      .addCase(toggleFavorite.pending, (state, action) => {
        const { flight, adding } = action.meta.arg;
        state.ids = adding ? [...new Set([...state.ids, flight.id])] : state.ids.filter((item) => item !== flight.id);
      })
      .addCase(toggleFavorite.rejected, (state, action) => {
        const { flight, adding } = action.meta.arg;
        state.ids = adding ? state.ids.filter((item) => item !== flight.id) : [...new Set([...state.ids, flight.id])];
      });
  },
});

export const { favoritesSwitched, favoritesReceived, favoritesFailed } = favoritesSlice.actions;
export default favoritesSlice.reducer;
export const selectFavoriteIds = (state) => state.favorites.ids;
export const selectIsFavorite = (id) => (state) => state.favorites.ids.includes(id);
