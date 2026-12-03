import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db, requireFirebase, toMillis } from "./app.js";

/**
 * shares/{token} — "Follow my flight" links for family and friends. Anyone with the link can open it
 * (no account needed); the token is random and long, so links cannot be guessed, and the rules
 * allow reading one document by its id but never listing the collection.
 *   uid, ownerName, flightId, flightNumber, seat, message, createdAt
 */
const randomToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

export async function createShare(user, { flightId, flightNumber, seat = "", message = "" }) {
  requireFirebase();
  const token = randomToken();
  await setDoc(doc(db, "shares", token), {
    uid: user.uid,
    ownerName: user.displayName,
    flightId,
    flightNumber,
    seat,
    message: message.trim().slice(0, 140),
    createdAt: serverTimestamp(),
  });
  return token;
}

export function subscribeShare(token, onChange, onError) {
  requireFirebase();
  return onSnapshot(
    doc(db, "shares", token),
    (snap) => onChange(snap.exists() ? { token, ...snap.data(), createdAt: toMillis(snap.data().createdAt) } : null),
    onError,
  );
}

export async function deleteShare(token) {
  requireFirebase();
  await deleteDoc(doc(db, "shares", token));
}
