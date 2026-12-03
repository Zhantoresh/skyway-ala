import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { getFlightsByIds } from "../services/api/flightsApi.js";
import { subscribeProposals } from "../services/firebase/trips.js";
import { selectActiveBookings } from "../store/bookingsSlice.js";
import { selectFavoriteIds } from "../store/favoritesSlice.js";
import { notified } from "../store/notificationsSlice.js";
import { selectTrips } from "../store/tripsSlice.js";

const WATCH_EVERY_MS = 60_000;
const BOOKED_EVENTS = ["checkin", "boarding", "final", "delayed", "cancelled", "departed", "landed"];
const SAVED_EVENTS = ["boarding", "delayed", "cancelled"];

/**
 * Background watcher (runs in the app shell) that turns changes into notifications:
 *   - booked & saved flights: check-in opened, boarding, final call, delay, cancellation…
 *   - trips: somebody joined your trip, a companion proposed a change (realtime)
 * Each event has a dedupeKey, so the same event is never notified twice.
 */
export function useFlightWatcher(user) {
  const store = useStore();
  const rawDispatch = useDispatch();
  // send an event only once: an already shown one is not dispatched again (clean Redux DevTools log)
  const dispatch = useCallback(
    (action) => {
      const key = action.payload?.dedupeKey;
      if (key && store.getState().notifications.items.some((item) => item.dedupeKey === key)) return;
      rawDispatch(action);
    },
    [store, rawDispatch],
  );
  const bookings = useSelector(selectActiveBookings);
  const favorites = useSelector(selectFavoriteIds);
  const trips = useSelector(selectTrips);
  const previousTrips = useRef(null);

  // ---- flight statuses ----
  const bookedIds = bookings.map((b) => b.flightId).join(",");
  const savedIds = favorites.join(",");
  useEffect(() => {
    const booked = bookedIds ? bookedIds.split(",") : [];
    const saved = savedIds ? savedIds.split(",").filter((id) => !booked.includes(id)) : [];
    const ids = [...booked, ...saved];
    if (!ids.length) return undefined;
    const controller = new AbortController();

    async function check() {
      try {
        const flights = await getFlightsByIds(ids, { signal: controller.signal });
        for (const flight of flights) {
          const isBooked = booked.includes(flight.id);
          if (!(isBooked ? BOOKED_EVENTS : SAVED_EVENTS).includes(flight.status)) continue;
          // only events of the last hours — not "landed" for a flight from last week
          const age = Date.now() - new Date(flight.estimatedDeparture).getTime();
          if (age > 6 * 3600_000) continue;
          dispatch(
            notified({
              type: flight.status === "checkin" || flight.status === "boarding" ? "gate" : "status",
              key: `notifications.flight.${flight.status}`,
              params: { flight: flight.flightNumber, gate: flight.gate, delay: flight.delayMin },
              link: `/flights/${flight.id}`,
              dedupeKey: `${flight.id}:${flight.status}`,
            }),
          );
        }
      } catch {
        // offline: try again next minute
      }
    }

    check();
    const timer = setInterval(check, WATCH_EVERY_MS);
    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [bookedIds, savedIds, dispatch]);

  // ---- new members in my trips ----
  useEffect(() => {
    if (!user) {
      previousTrips.current = null;
      return;
    }
    const before = previousTrips.current;
    previousTrips.current = trips;
    if (!before) return;
    for (const trip of trips) {
      const old = before.find((item) => item.id === trip.id);
      if (!old) continue;
      for (const uid of trip.memberUids.filter((id) => !old.memberUids.includes(id) && id !== user.uid)) {
        dispatch(
          notified({
            type: "trip",
            key: "notifications.joined",
            params: { name: trip.members[uid]?.name ?? "", trip: trip.title },
            link: `/trips/${trip.id}`,
            dedupeKey: `${trip.id}:join:${uid}`,
          }),
        );
      }
    }
  }, [trips, user, dispatch]);

  // ---- proposals in trips I organize ----
  const organizedIds = trips
    .filter((trip) => user && trip.members?.[user.uid]?.role === "organizer")
    .map((trip) => `${trip.id}|${trip.title}`)
    .join(",");
  useEffect(() => {
    if (!organizedIds || !user) return undefined;
    const stops = organizedIds.split(",").map((entry) => {
      const [tripId, title] = entry.split("|");
      return subscribeProposals(
        tripId,
        (proposals) => {
          for (const proposal of proposals.filter((p) => p.status === "pending" && p.authorUid !== user.uid)) {
            dispatch(
              notified({
                type: "proposal",
                key: "notifications.proposal",
                params: { name: proposal.authorName, trip: title },
                link: `/trips/${tripId}`,
                dedupeKey: `proposal:${proposal.id}`,
              }),
            );
          }
        },
        () => {},
      );
    });
    return () => stops.forEach((stop) => stop());
  }, [organizedIds, user, dispatch]);
}
