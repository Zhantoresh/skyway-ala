import { getFlightById, getFlights, normalizeParams } from "../services/api/flightsApi.js";
import { useFetch } from "./useFetch.js";

// The flights list for the current URL query (search, filters, sort, page).
// The key is built from the NORMALIZED params, so "?page=1" and "" share one cache entry.
export function useFlights(searchParams) {
  const params = normalizeParams(searchParams);
  const key = `flights:${JSON.stringify(params)}`;
  return { ...useFetch(key, (signal) => getFlights(params, { signal }), { ttl: 30_000 }), params };
}

export function useFlight(flightId) {
  return useFetch(flightId ? `flight:${flightId}` : null, (signal) => getFlightById(flightId, { signal }), { ttl: 30_000 });
}
