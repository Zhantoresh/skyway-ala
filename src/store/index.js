import { configureStore } from "@reduxjs/toolkit";
import { configureApi } from "../services/api/flightsApi.js";
import { loadJSON } from "../services/storage.js";
import bookingsReducer from "./bookingsSlice.js";
import favoritesReducer from "./favoritesSlice.js";
import { listener } from "./listeners.js";
import notificationsReducer, { createNotifications } from "./notificationsSlice.js";
import settingsReducer, { createSettings, settingsSynced } from "./settingsSlice.js";
import toastsReducer from "./toastsSlice.js";
import tripsReducer from "./tripsSlice.js";

/**
 * Global state (Redux Toolkit) — only what many screens share:
 *   settings       language, theme, currency, demo "slow network"           (localStorage)
 *   favorites      saved flights: guest → localStorage, account → Firestore
 *   trips          trips of the account (realtime from Firestore)
 *   bookings       bookings of the account (realtime from Firestore)
 *   notifications  the bell: in-app notifications, per owner              (localStorage)
 *   toasts         pop-up messages
 * Auth state is in AuthContext. Flight lists/details are server data → useFetch + cache,
 * and form inputs / open menus are local useState in their components.
 */
export function makeStore() {
  const settings = createSettings(loadJSON("settings", {}));
  configureApi({ slowNetwork: settings.slowNetwork });
  return configureStore({
    reducer: {
      settings: settingsReducer,
      favorites: favoritesReducer,
      trips: tripsReducer,
      bookings: bookingsReducer,
      notifications: notificationsReducer,
      toasts: toastsReducer,
    },
    preloadedState: {
      settings,
      favorites: { owner: null, ids: loadJSON("favorites:guest", []), status: "ready", error: null },
      notifications: createNotifications(loadJSON("notifications:guest", {}), null),
    },
    middleware: (getDefault) => getDefault().prepend(listener.middleware),
  });
}

export const store = makeStore();

// Two tabs of the app: settings changed in one (language, theme, notifications…) apply in the other.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== "skyway:settings" || !event.newValue) return;
    try {
      store.dispatch(settingsSynced(JSON.parse(event.newValue)));
    } catch {
      // ignore broken values
    }
  });
}