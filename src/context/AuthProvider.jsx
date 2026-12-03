import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { AuthContext } from "./AuthContext.js";
import { signOut as signOutRequest, subscribeToAuth } from "../services/firebase/auth.js";
import { ensureProfile } from "../services/firebase/profiles.js";
import { subscribeBookings } from "../services/firebase/bookings.js";
import { addFavorite, subscribeFavorites } from "../services/firebase/favorites.js";
import { subscribeTrips } from "../services/firebase/trips.js";
import { loadJSON, saveJSON } from "../services/storage.js";
import { bookingsCleared, bookingsFailed, bookingsLoading, bookingsReceived } from "../store/bookingsSlice.js";
import { favoritesFailed, favoritesReceived, favoritesSwitched } from "../store/favoritesSlice.js";
import { createNotifications, notificationsSwitched } from "../store/notificationsSlice.js";
import { tripsCleared, tripsFailed, tripsLoading, tripsReceived } from "../store/tripsSlice.js";

/**
 * Auth state for the whole app (React Context): who is signed in and whether Firebase has answered yet.
 * When the user changes, it also switches the personal data in Redux:
 *   signed in  → realtime subscriptions to the account's favorites, trips and bookings in Firestore
 *   signed out → subscriptions stop, personal data is removed from memory, guest data comes back
 */
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const dispatch = useDispatch();

  useEffect(
    () =>
      subscribeToAuth((nextUser) => {
        setUser(nextUser);
        setLoading(false);
      }),
    [],
  );

  
  useEffect(() => {
    if (!user) {
      dispatch(favoritesSwitched({ owner: null, ids: loadJSON("favorites:guest", []) }));
      dispatch(notificationsSwitched(createNotifications(loadJSON("notifications:guest", {}), null)));
      dispatch(tripsCleared());
      dispatch(bookingsCleared());
      return undefined;
    }

    const uid = user.uid;
    const fail = (action) => (err) => {
      setError(err);
      dispatch(action(err.code ?? err.message));
    };

    dispatch(notificationsSwitched(createNotifications(loadJSON(`notifications:${uid}`, {}), uid)));
    dispatch(favoritesSwitched({ owner: uid, ids: [], status: "loading" }));
    dispatch(tripsLoading());
    dispatch(bookingsLoading());


    const guestFavorites = loadJSON("favorites:guest", []);
    if (guestFavorites.length) {
      saveJSON("favorites:guest", undefined);
      for (const id of guestFavorites) {
        addFavorite(uid, { id }).catch(() => {});
      }
    }

    ensureProfile(user).then(setProfile, () => setProfile(null));

    const stops = [
      subscribeFavorites(uid, (ids) => dispatch(favoritesReceived(ids)), fail(favoritesFailed)),
      subscribeTrips(uid, (trips) => dispatch(tripsReceived(trips)), fail(tripsFailed)),
      subscribeBookings(uid, (bookings) => dispatch(bookingsReceived(bookings)), fail(bookingsFailed)),
    ];
    return () => stops.forEach((stop) => stop());
  }, [user, dispatch]);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      error,
      setProfile,
      signOut: async () => {
        await signOutRequest();
      },
    }),
    [user, profile, loading, error],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
