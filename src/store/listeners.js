import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import { translate } from "../i18n/index.js";
import { formatDateTime } from "../i18n/format.js";
import { configureApi } from "../services/api/flightsApi.js";
import { sendEmail } from "../services/live/email.js";
import { showBrowserNotification } from "../services/notify.js";
import { saveJSON } from "../services/storage.js";
import { bookSeat, cancelBooking, checkIn } from "./bookingsSlice.js";
import { toggleFavorite } from "./favoritesSlice.js";
import { notified } from "./notificationsSlice.js";
import {
  browserNotificationsChanged,
  currencyChanged,
  languageChanged,
  lastSearchSaved,
  slowNetworkToggled,
  themeChanged,
} from "./settingsSlice.js";
import { toastAdded } from "./toastsSlice.js";
import { createTrip, deleteTrip, moveTrip, updateTrip } from "./tripsSlice.js";

// Side effects live here, not in components or reducers:
// saving to localStorage, toasts, notifications (in-app, browser, e-mail).
export const listener = createListenerMiddleware();
const on = listener.startListening;

// ---------- settings → localStorage, API mode ----------
on({
  matcher: isAnyOf(languageChanged, themeChanged, currencyChanged, slowNetworkToggled, browserNotificationsChanged, lastSearchSaved),
  effect: (_action, api) => {
    const { settings } = api.getState();
    saveJSON("settings", settings);
    configureApi({ slowNetwork: settings.slowNetwork });
  },
});

// ---------- guest favorites → localStorage ----------
on({
  matcher: isAnyOf(toggleFavorite.pending, toggleFavorite.rejected),
  effect: (_action, api) => {
    const { favorites } = api.getState();
    if (!favorites.owner) saveJSON("favorites:guest", favorites.ids);
  },
});
on({
  actionCreator: toggleFavorite.fulfilled,
  effect: (action, api) => {
    api.dispatch(toastAdded({ kind: "success", key: action.payload.adding ? "favorites.added" : "favorites.removed" }));
  },
});
on({
  actionCreator: toggleFavorite.rejected,
  effect: (_action, api) => api.dispatch(toastAdded({ kind: "error", key: "favorites.failed" })),
});

// ---------- notifications → localStorage (per owner) and the system tray ----------
on({
  predicate: (_action, current, previous) => current.notifications !== previous.notifications,
  effect: (_action, api) => {
    const { notifications } = api.getState();
    saveJSON(`notifications:${notifications.owner ?? "guest"}`, { items: notifications.items });
  },
});
on({
  actionCreator: notified,
  effect: (action, api) => {
    const { settings, notifications } = api.getState();
    const added = notifications.items[0];
    if (!settings.browserNotifications || added?.id !== action.payload.id) return;
    const t = (key, params) => translate(settings.language, key, params);
    showBrowserNotification(t(`notifications.types.${action.payload.type}`), t(action.payload.key, action.payload.params), action.payload.link);
  },
});

// ---------- bookings ----------
on({
  actionCreator: bookSeat.fulfilled,
  effect: async (action, api) => {
    const { flightNumber, seat, bookingId, departure, destination, passenger, email, price, tripTitle } = action.payload;
    api.dispatch(toastAdded({ kind: "success", key: "booking.done", params: { flight: flightNumber, seat } }));
    api.dispatch(
      notified({
        type: "booking",
        key: tripTitle ? "notifications.bookedTrip" : "notifications.booked",
        params: { flight: flightNumber, seat, trip: tripTitle ?? "" },
        link: `/profile/bookings/${bookingId}`,
      }),
    );
    // e-mail confirmation (only when EmailJS keys are configured)
    const { language } = api.getState().settings;
    try {
      const sent = await sendEmail({
        to_email: email,
        to_name: passenger,
        flight: flightNumber,
        seat,
        destination: destination.name?.[language] ?? destination.iata,
        departure: formatDateTime(departure, language),
        price: `${price} KZT`,
      });
      if (sent) api.dispatch(toastAdded({ kind: "info", key: "booking.emailSent", params: { email } }));
    } catch {
      // e-mail is a bonus — the booking is already saved
    }
  },
});
on({
  actionCreator: bookSeat.rejected,
  effect: (action, api) => {
    const error = action.payload ?? {};
    const key =
      error.name === "SeatTakenError" ? "booking.errors.seatTaken" : error.reason ? `booking.errors.${error.reason}` : "booking.errors.generic";
    api.dispatch(toastAdded({ kind: "error", key, params: { seat: error.seat ?? "" } }));
  },
});
on({
  actionCreator: cancelBooking.fulfilled,
  effect: (action, api) => {
    const booking = action.payload;
    api.dispatch(toastAdded({ kind: "success", key: "booking.cancelled", params: { flight: booking.flightNumber } }));
    api.dispatch(notified({ type: "booking", key: "notifications.cancelled", params: { flight: booking.flightNumber, seat: booking.seat } }));
  },
});
on({
  actionCreator: checkIn.fulfilled,
  effect: (action, api) => {
    const booking = action.payload;
    api.dispatch(toastAdded({ kind: "success", key: "booking.checkedIn", params: { flight: booking.flightNumber } }));
    api.dispatch(
      notified({ type: "booking", key: "notifications.checkedIn", params: { flight: booking.flightNumber }, link: `/profile/bookings/${booking.id}` }),
    );
  },
});

// ---------- trips ----------
const tripToasts = [
  [createTrip.fulfilled, "trips.created"],
  [updateTrip.fulfilled, "trips.saved"],
  [deleteTrip.fulfilled, "trips.deleted"],
  [moveTrip.fulfilled, "trips.moved"],
];
for (const [actionCreator, key] of tripToasts) {
  on({ actionCreator, effect: (_action, api) => api.dispatch(toastAdded({ kind: "success", key })) });
}
on({
  matcher: isAnyOf(createTrip.rejected, updateTrip.rejected, deleteTrip.rejected, moveTrip.rejected, cancelBooking.rejected, checkIn.rejected),
  effect: (action, api) => {
    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    api.dispatch(toastAdded({ kind: "error", key: offline ? "errors.offlineAction" : "errors.saveFailed", params: { message: action.error?.message ?? "" } }));
  },
});
