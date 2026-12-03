import {
  collection,
  doc,
  increment,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, requireFirebase, toMillis } from "./app.js";

/**
 * Booking — the business operation that connects a Flight (primary entity, Flights API) with a
 * Trip (secondary entity, Firestore). One transaction:
 *   1. checks the seat is free (not sold outside the app, no document in flightSeats/{flightId}/seats/{seat})
 *   2. takes the seat           flightSeats/{flightId}/seats/{seat}  { uid, bookingId, createdAt }
 *   3. creates the booking      bookings/{id}
 *   4. adds a leg to the trip   trips/{tripId}.legs  and increases trips/{tripId}.spent
 * Cancelling does the opposite in one transaction, so the data never ends half-changed.
 *
 * bookings/{id}
 *   uid, passenger, email, flightId, flightNumber, destination (IATA), departure (ISO), seat, cabin,
 *   price (KZT), tripId | null, status: confirmed | cancelled, checkedIn: boolean, createdAt
 */
export class SeatTakenError extends Error {
  constructor(seat) {
    super(`Seat ${seat} has just been taken`);
    this.name = "SeatTakenError";
    this.seat = seat;
  }
}
export class BookingRuleError extends Error {
  constructor(reason) {
    super(reason);
    this.name = "BookingRuleError";
    this.reason = reason; // i18n key under booking.errors
  }
}

const fromDoc = (snap) => {
  const data = snap.data();
  return { id: snap.id, ...data, createdAt: toMillis(data.createdAt), checkedInAt: toMillis(data.checkedInAt) };
};

export function subscribeBookings(uid, onChange, onError) {
  requireFirebase();
  const q = query(collection(db, "bookings"), where("uid", "==", uid));
  return onSnapshot(
    q,
    (snap) => onChange(snap.docs.map(fromDoc).sort((a, b) => a.departure.localeCompare(b.departure))),
    onError,
  );
}

// seats booked through the app on one flight, realtime (the seat map updates for everybody)
export function subscribeTakenSeats(flightId, onChange, onError) {
  requireFirebase();
  return onSnapshot(
    collection(db, "flightSeats", flightId, "seats"),
    (snap) => onChange(snap.docs.map((d) => d.id)),
    onError,
  );
}

export async function bookSeat({ user, flight, seat, cabin, price, passenger, trip }) {
  requireFirebase();
  if (flight.soldSeats?.includes(seat)) throw new SeatTakenError(seat);
  const departure = new Date(flight.estimatedDeparture).getTime();
  if (flight.cancelled || departure - Date.now() < 45 * 60_000) throw new BookingRuleError("closed");

  const seatRef = doc(db, "flightSeats", flight.id, "seats", seat);
  const bookingRef = doc(collection(db, "bookings"));
  const tripRef = trip ? doc(db, "trips", trip.id) : null;

  await runTransaction(db, async (tx) => {
    const seatSnap = await tx.get(seatRef);
    if (seatSnap.exists()) throw new SeatTakenError(seat);
    let tripLegs = [];
    if (tripRef) {
      const tripSnap = await tx.get(tripRef);
      tripLegs = tripSnap.data()?.legs ?? [];
      const role = tripSnap.data()?.members?.[user.uid]?.role;
      if (!tripSnap.exists() || !["organizer", "companion"].includes(role)) throw new BookingRuleError("tripRole");
    }

    tx.set(seatRef, { uid: user.uid, bookingId: bookingRef.id, createdAt: serverTimestamp() });
    tx.set(bookingRef, {
      uid: user.uid,
      passenger: passenger.trim(),
      email: user.email ?? "",
      flightId: flight.id,
      flightNumber: flight.flightNumber,
      destination: flight.destination.iata,
      departure: flight.estimatedDeparture,
      seat,
      cabin,
      price,
      tripId: trip?.id ?? null,
      status: "confirmed",
      checkedIn: false,
      createdAt: serverTimestamp(),
    });
    if (tripRef) {
      tx.update(tripRef, {
        legs: [
          ...tripLegs,
          {
            bookingId: bookingRef.id,
            flightId: flight.id,
            flightNumber: flight.flightNumber,
            destination: flight.destination.iata,
            departure: flight.estimatedDeparture,
            seat,
            cabin,
            price,
            passenger: passenger.trim(),
            bookedBy: user.uid,
          },
        ],
        spent: increment(price),
        status: "booked",
        updatedAt: serverTimestamp(),
      });
    }
  });
  return bookingRef.id;
}

export async function cancelBooking(booking) {
  requireFirebase();
  const seatRef = doc(db, "flightSeats", booking.flightId, "seats", booking.seat);
  const bookingRef = doc(db, "bookings", booking.id);
  const tripRef = booking.tripId ? doc(db, "trips", booking.tripId) : null;

  await runTransaction(db, async (tx) => {
    const tripSnap = tripRef ? await tx.get(tripRef) : null;
    tx.delete(seatRef);
    tx.update(bookingRef, { status: "cancelled" });
    if (tripSnap?.exists()) {
      const legs = (tripSnap.data().legs ?? []).filter((leg) => leg.bookingId !== booking.id);
      tx.update(tripRef, {
        legs,
        spent: increment(-booking.price),
        status: legs.length ? "booked" : "planning",
        updatedAt: serverTimestamp(),
      });
    }
  });
}

// online check-in opens 24 h and closes 1 h before departure
export async function checkIn(booking) {
  requireFirebase();
  await updateDoc(doc(db, "bookings", booking.id), { checkedIn: true, checkedInAt: serverTimestamp() });
}
