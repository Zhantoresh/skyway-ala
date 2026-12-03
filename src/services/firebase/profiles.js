import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db, requireFirebase, toMillis } from "./app.js";

/**
 * users/{uid} — public-ish profile of a passenger (only the owner can read and write it)
 *   displayName, email, homeCurrency ("kzt" | "usd" | "eur" | "rub"), newsletter: boolean, createdAt
 */
const fromDoc = (snap) => {
  const data = snap.data();
  return { uid: snap.id, ...data, createdAt: toMillis(data.createdAt) };
};

export async function ensureProfile(user) {
  requireFirebase();
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const profile = fromDoc(snap);
    // the name is set a moment after signup — keep the profile document in step with it
    if (user.displayName && profile.displayName !== user.displayName) {
      await updateDoc(ref, { displayName: user.displayName });
      profile.displayName = user.displayName;
    }
    return profile;
  }
  const profile = { displayName: user.displayName, email: user.email ?? "", homeCurrency: "kzt", newsletter: false, createdAt: serverTimestamp() };
  await setDoc(ref, profile);
  return { uid: user.uid, ...profile, createdAt: Date.now() };
}

export async function updateProfileDoc(uid, patch) {
  requireFirebase();
  await updateDoc(doc(db, "users", uid), patch);
}