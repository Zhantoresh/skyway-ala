import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db, requireFirebase } from "./app.js";

/**
 * users/{uid}/favorites/{flightId} — flights the passenger saved ("watch list")
 *   flightId, flightNumber, destination (IATA), addedAt
 * Guests keep favorites in localStorage instead (see store/favoritesSlice.js).
 */
export function subscribeFavorites(uid, onChange, onError) {
  requireFirebase();
  return onSnapshot(
    collection(db, "users", uid, "favorites"),
    (snap) => onChange(snap.docs.map((d) => d.id)),
    onError,
  );
}

export async function addFavorite(uid, flight) {
  requireFirebase();
  await setDoc(doc(db, "users", uid, "favorites", flight.id), {
    flightId: flight.id,
    flightNumber: flight.flightNumber ?? "",
    destination: flight.destination?.iata ?? "",
    addedAt: serverTimestamp(),
  });
}

export async function removeFavorite(uid, flightId) {
  requireFirebase();
  await deleteDoc(doc(db, "users", uid, "favorites", flightId));
}
