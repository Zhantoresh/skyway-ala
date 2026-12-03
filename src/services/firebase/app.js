import { initializeApp } from "firebase/app";
import { ReCaptchaV3Provider, initializeAppCheck } from "firebase/app-check";
import { getAuth } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

// Firebase config comes from .env.local (see .env.example). VITE_ values are built into the
// bundle — that is normal for Firebase web keys; firestore.rules protect the data.
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseEnabled = Boolean(config.apiKey && config.projectId);
export const app = firebaseEnabled ? initializeApp(config) : null;

// Bot protection: App Check with reCAPTCHA v3 (only when a site key is configured).
const recaptchaKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
if (app && recaptchaKey) {
  initializeAppCheck(app, { provider: new ReCaptchaV3Provider(recaptchaKey), isTokenAutoRefreshEnabled: true });
}

export const auth = app ? getAuth(app) : null;

// Firestore keeps a copy of the documents it has read in IndexedDB: trips, bookings and favorites
// open offline, and changes made offline are sent when the connection returns.
export const db = app
  ? initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      experimentalAutoDetectLongPolling: true,
    })
  : null;

export class ServiceUnavailableError extends Error {
  constructor() {
    super("Accounts are not configured (Firebase keys are missing)");
    this.name = "ServiceUnavailableError";
  }
}

export function requireFirebase() {
  if (!firebaseEnabled) throw new ServiceUnavailableError();
}

// Firestore Timestamp | Date | number → milliseconds (plain numbers are safe in Redux)
export const toMillis = (value) =>
  value == null ? null : typeof value === "number" ? value : value.toMillis ? value.toMillis() : new Date(value).getTime();
