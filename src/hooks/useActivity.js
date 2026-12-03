import { useMemo } from "react";
import { useSelector } from "react-redux";
import { selectBookings } from "../store/bookingsSlice.js";
import { selectTrips } from "../store/tripsSlice.js";
import { useAuth } from "./useAuth.js";
import { useNow } from "./useNow.js";

// Personal activity feed + totals for Profile and Dashboard, computed from the user's own data.
export function useActivity() {
  const { user } = useAuth();
  const bookings = useSelector(selectBookings);
  const trips = useSelector(selectTrips);
  const now = useNow(60_000);

  return useMemo(() => {
    const active = bookings.filter((b) => b.status === "confirmed");
    const events = [
      ...bookings.map((b) => ({ id: `b-${b.id}`, time: b.createdAt, kind: b.status === "cancelled" ? "cancelled" : "booked", booking: b })),
      ...bookings.filter((b) => b.checkedIn).map((b) => ({ id: `c-${b.id}`, time: b.checkedInAt, kind: "checkedIn", booking: b })),
      ...trips.filter((trip) => trip.ownerUid === user?.uid).map((trip) => ({ id: `t-${trip.id}`, time: trip.createdAt, kind: "tripCreated", trip })),
      ...trips.filter((trip) => trip.ownerUid !== user?.uid).map((trip) => ({ id: `j-${trip.id}`, time: trip.updatedAt, kind: "tripJoined", trip })),
    ]
      .filter((event) => event.time)
      .sort((a, b) => b.time - a.time);
    return {
      events,
      totals: {
        bookings: active.length,
        upcoming: active.filter((b) => new Date(b.departure).getTime() > now).length,
        spent: active.reduce((sum, b) => sum + b.price, 0),
        trips: trips.length,
        organized: trips.filter((trip) => trip.ownerUid === user?.uid).length,
      },
    };
  }, [bookings, trips, user, now]);
}
