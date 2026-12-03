import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from "firebase/auth";
import { auth, firebaseEnabled, requireFirebase, toMillis } from "./app.js";

// Plain, serializable user object for the app (the Firebase User has methods).
export const toUser = (fbUser) =>
  fbUser
    ? {
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName || (fbUser.email ? fbUser.email.split("@")[0] : "Passenger"),
        photoURL: fbUser.photoURL ?? null,
        provider: fbUser.providerData?.[0]?.providerId ?? "password",
        createdAt: toMillis(fbUser.metadata?.creationTime) ?? null,
        lastLoginAt: toMillis(fbUser.metadata?.lastSignInTime) ?? null,
      }
    : null;

// Firebase reports the new user right after createUser — BEFORE updateProfile has set the name,
// so the app would show "bot123" (from the e-mail). After the name is saved we tell the
// subscribers again (Firebase itself does not fire onAuthStateChanged for profile updates).
const subscribers = new Set();

export function subscribeToAuth(callback) {
  if (!firebaseEnabled) {
    callback(null);
    return () => {};
  }
  subscribers.add(callback);
  const stop = onAuthStateChanged(auth, (fbUser) => callback(toUser(fbUser)));
  return () => {
    subscribers.delete(callback);
    stop();
  };
}

export async function signInWithGoogle() {
  requireFirebase();
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
  return toUser(user);
}

export async function signInWithEmail(email, password) {
  requireFirebase();
  const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
  return toUser(user);
}

export async function signUpWithEmail({ email, password, displayName }) {
  requireFirebase();
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(user, { displayName: displayName.trim() });
  const signedUp = toUser(auth.currentUser ?? user);
  subscribers.forEach((callback) => callback(signedUp));
  return signedUp;
}

export async function resetPassword(email) {
  requireFirebase();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOut() {
  if (firebaseEnabled) await firebaseSignOut(auth);
}

// Firebase error → i18n key ("auth.errors.*")
export function authErrorKey(err) {
  if (err?.name === "ServiceUnavailableError") return "auth.errors.notConfigured";
  const known = {
    "auth/invalid-email": "invalidEmail",
    "auth/invalid-credential": "wrongPassword",
    "auth/wrong-password": "wrongPassword",
    "auth/user-not-found": "wrongPassword",
    "auth/email-already-in-use": "emailInUse",
    "auth/weak-password": "weakPassword",
    "auth/too-many-requests": "tooMany",
    "auth/network-request-failed": "network",
    "auth/popup-closed-by-user": "popupClosed",
    "auth/cancelled-popup-request": "popupClosed",
    "auth/popup-blocked": "popupBlocked",
  };
  return `auth.errors.${known[err?.code] ?? "generic"}`;
}