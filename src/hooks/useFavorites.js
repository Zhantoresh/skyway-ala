import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectFavoriteIds, toggleFavorite } from "../store/favoritesSlice.js";

// Saved flights for guests (this device) and accounts (Firestore) — the same API for both.
export function useFavorites() {
  const ids = useSelector(selectFavoriteIds);
  const status = useSelector((state) => state.favorites.status);
  const owner = useSelector((state) => state.favorites.owner);
  const dispatch = useDispatch();
  const toggle = useCallback((flight) => dispatch(toggleFavorite({ flight, adding: !ids.includes(flight.id) })), [dispatch, ids]);
  const isFavorite = useCallback((id) => ids.includes(id), [ids]);
  return { ids, status, isGuest: !owner, isFavorite, toggle };
}
