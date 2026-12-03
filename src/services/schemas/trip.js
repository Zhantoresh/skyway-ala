/**
 * Trip — the secondary entity (full CRUD, stored in Firestore "trips/{tripId}").
 *   title       string 3–60            required
 *   destination IATA code ("IST")       optional, one of the airports we fly to
 *   startDate   "YYYY-MM-DD"           required
 *   endDate     "YYYY-MM-DD"           required, ≥ startDate, trip ≤ 60 days
 *   budget      number of tenge         0 … 50 000 000
 *   note        string ≤ 500
 *   status      planning | booked | completed | cancelled
 *   ownerUid, ownerName                 set by the service
 *   members     { [uid]: { role: "organizer" | "companion" | "viewer", name } }
 *   memberUids  string[]                for the "my trips" query and the security rules
 *   legs        [{ bookingId, flightId, flightNumber, seat, cabin, price, passenger, departure, destination }]
 *   spent       number — sum of legs[].price (changed only by booking / cancelling)
 *   createdAt, updatedAt               server timestamps
 */
export const TRIP_STATUSES = ["planning", "booked", "completed", "cancelled"];
export const ROLES = ["organizer", "companion", "viewer"];

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const days = (from, to) => (new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86_400_000;

// returns { field: i18nKey } — empty object when valid
export function validateTrip(values) {
  const errors = {};
  const title = String(values.title ?? "").trim();
  if (!title) errors.title = "validation.required";
  else if (title.length < 3) errors.title = "validation.min3";
  else if (title.length > 60) errors.title = "validation.max60";

  if (!DATE.test(values.startDate ?? "")) errors.startDate = "validation.required";
  if (!DATE.test(values.endDate ?? "")) errors.endDate = "validation.required";
  else if (!errors.startDate && days(values.startDate, values.endDate) < 0) errors.endDate = "validation.endBeforeStart";
  else if (!errors.startDate && days(values.startDate, values.endDate) > 60) errors.endDate = "validation.tooLong";

  const budget = Number(values.budget);
  if (values.budget !== "" && values.budget != null && (!Number.isFinite(budget) || budget < 0 || budget > 50_000_000)) {
    errors.budget = "validation.budget";
  }
  if (String(values.note ?? "").length > 500) errors.note = "validation.max500";
  if (values.status && !TRIP_STATUSES.includes(values.status)) errors.status = "validation.required";
  return errors;
}

// form values → the fields we store (trimmed, numbers as numbers)
export function cleanTrip(values) {
  return {
    title: String(values.title).trim(),
    destination: values.destination || "",
    startDate: values.startDate,
    endDate: values.endDate,
    budget: values.budget === "" || values.budget == null ? 0 : Math.round(Number(values.budget)),
    note: String(values.note ?? "").trim(),
    status: values.status || "planning",
  };
}

export const canEditTrip = (trip, uid) => trip?.members?.[uid]?.role === "organizer";
export const canBookIntoTrip = (trip, uid) => ["organizer", "companion"].includes(trip?.members?.[uid]?.role);
export const roleOf = (trip, uid) => trip?.members?.[uid]?.role ?? null;
