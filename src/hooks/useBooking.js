import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { bookingState, seatMapFor, seatPrice } from "../services/booking.js";
import { subscribeTakenSeats } from "../services/firebase/bookings.js";
import { canBookIntoTrip } from "../services/schemas/trip.js";
import { invalidate } from "../services/cache.js";
import { bookSeat } from "../store/bookingsSlice.js";
import { selectTrips } from "../store/tripsSlice.js";
import { useAuth } from "./useAuth.js";
import { useNow } from "./useNow.js";

/**
 * Business logic of booking a seat (used by BookingPage):
 *   - seat map of the aircraft + seats sold outside the app + seats booked in the app (realtime)
 *   - selected seat, its price with extras, passenger name, optional trip to add the flight to
 *   - rules: booking closes 45 min before departure; only organizer/companion can book into a trip
 *   - submit(): runs the transaction, returns the new booking id
 */
export function useBooking(flight) {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const now = useNow(15_000);
  const trips = useSelector(selectTrips);

  const [takenInApp, setTakenInApp] = useState([]);
  const [seatsError, setSeatsError] = useState(null);
  const [seatId, setSeatId] = useState(null);
  const [passenger, setPassenger] = useState(user?.displayName ?? "");
  const [tripId, setTripId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // realtime: a seat booked by somebody else disappears from the map at once
  useEffect(() => {
    if (!flight?.id) return undefined;
    return subscribeTakenSeats(flight.id, setTakenInApp, setSeatsError);
  }, [flight?.id]);

  const seatMap = useMemo(() => (flight ? seatMapFor(flight) : { rows: [], seats: {} }), [flight]);
  const taken = useMemo(() => new Set([...(flight?.soldSeats ?? []), ...takenInApp]), [flight, takenInApp]);
  const seat = seatId ? seatMap.seats[seatId] : null;
  const price = seat && flight ? seatPrice(flight, seat) : null;
  const state = flight ? bookingState(flight, now) : "closed";
  const bookableTrips = useMemo(() => trips.filter((trip) => canBookIntoTrip(trip, user?.uid) && trip.status !== "cancelled"), [trips, user]);
  const freeSeats = flight ? flight.totalSeats - taken.size : 0;

  // the selected seat was just taken by someone else → unselect it (derived, no effect needed)
  const selectedSeat = seat && taken.has(seat.id) ? null : seat;

  const errors = {};
  if (!selectedSeat) errors.seat = "booking.pickSeat";
  if (passenger.trim().length < 2) errors.passenger = "validation.name";

  async function submit() {
    if (Object.keys(errors).length || state !== "open") return null;
    setSubmitting(true);
    try {
      const trip = bookableTrips.find((item) => item.id === tripId) ?? null;
      const result = await dispatch(
        bookSeat({ user, flight, seat: selectedSeat.id, cabin: selectedSeat.cabin, price: price.total, passenger, trip }),
      ).unwrap();
      invalidate(`flight:${flight.id}`); // cached details are out of date now
      return result.bookingId;
    } catch {
      return null; // the listener already showed the error toast
    } finally {
      setSubmitting(false);
    }
  }

  return {
    seatMap,
    taken,
    freeSeats,
    seat: selectedSeat,
    selectSeat: setSeatId,
    price,
    passenger,
    setPassenger,
    tripId,
    setTripId,
    bookableTrips,
    state,
    errors,
    seatsError,
    submitting,
    submit,
  };
}
