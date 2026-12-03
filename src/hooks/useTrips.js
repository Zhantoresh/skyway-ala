import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { roleOf } from "../services/schemas/trip.js";
import { subscribeProposals } from "../services/firebase/trips.js";
import { selectTripById, selectTrips, selectTripsStatus } from "../store/tripsSlice.js";
import { useAuth } from "./useAuth.js";

// Trips of the user + their role in each (the list is kept live by AuthProvider's subscription).
export function useTrips() {
  const { user } = useAuth();
  const trips = useSelector(selectTrips);
  const status = useSelector(selectTripsStatus);
  const error = useSelector((state) => state.trips.error);
  return { trips, status, error, roleIn: (trip) => roleOf(trip, user?.uid) };
}

// One trip + its proposals (realtime) + what the current user may do with it.
export function useTrip(tripId) {
  const { user } = useAuth();
  const trip = useSelector(selectTripById(tripId));
  const status = useSelector(selectTripsStatus);
  const [proposals, setProposals] = useState([]);
  const [proposalsError, setProposalsError] = useState(null);
  const exists = Boolean(trip);

  useEffect(() => {
    if (!exists) return undefined;
    return subscribeProposals(tripId, setProposals, setProposalsError);
  }, [tripId, exists]);

  const role = roleOf(trip, user?.uid);
  return {
    trip,
    loading: status === "loading" || status === "idle",
    notFound: status === "ready" && !trip,
    role,
    can: {
      edit: role === "organizer",
      invite: role === "organizer",
      book: role === "organizer" || role === "companion",
      propose: role === "companion",
    },
    proposals,
    proposalsError,
  };
}
