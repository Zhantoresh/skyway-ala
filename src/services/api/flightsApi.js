import { REGIONS } from "./data/places.js";
import { STATUSES, WINDOW_PAST_DAYS, flightById, flightsInWindow, statusAt, windowDates } from "./data/schedule.js";

const WINDOW_TODAY_INDEX = WINDOW_PAST_DAYS;

/**
 * Flights API — an extended Fake API that behaves like a real REST server:
 * every call is async (Promise + network delay), can be cancelled with an AbortSignal,
 * fails when the device is offline, and does search / filters / sorting / pagination
 * ON THE "SERVER" side from query parameters. The UI never filters a fetched page itself.
 *
 *   GET /flights?q=&airline=&region=&status=&terminal=&date=&maxPrice=&minSeats=&time=&past=&sort=&order=&page=&pageSize=
 *       → { items: FlightSummary[], total, page, pageSize, totalPages, dates: string[] }
 *       q         text search: flight number, airline, city (en/ru/kk), IATA code, country code
 *       airline   "KC,FS"            region  "domestic,cis,europe,middleEast,asia"
 *       status    "boarding,delayed" terminal "D" | "I"     date "2026-12-05"
 *       maxPrice  economy fare ≤ (KZT)    minSeats  free seats ≥      time "night|morning|day|evening"
 *       past      "1" = also flights that left more than 2 hours ago (hidden by default)
 *       sort      departure|price|duration|flightNumber|distance;  order asc|desc
 *       page      1…;  pageSize 10|20|50
 *   GET /stats/airport?date=   → aggregates for the Dashboard (counts by status, region, airline, hour)
 *   GET /flights/:id
 *       → Flight            (404 NotFoundError for an unknown id)
 *
 * Flight (details):
 *   id              "KC911-20261205"              unique, stable
 *   flightNumber    "KC 911"
 *   airline         { code, name, color }
 *   origin          { iata: "ALA", name: {en,ru,kk} }
 *   destination     { iata, name: {en,ru,kk}, country, region, lat, lon }
 *   date            "2026-12-05"                  departure date in Almaty
 *   scheduledDeparture / estimatedDeparture / estimatedArrival   ISO strings (UTC)
 *   delayMin, cancelled, status                   status: scheduled|checkin|boarding|final|delayed|departed|landed|cancelled
 *   durationMin, distanceKm, co2Kg, onTimeRate
 *   aircraft        { code, name }
 *   terminal        "D" (domestic) | "I" (international);  gate "A14";  checkInDesks "12–15"
 *   prices          { economy, business, currency: "KZT" }
 *   totalSeats, seatsAvailable, soldSeats: string[] (seat ids sold outside the app)
 *   baggage         { cabinKg, checkedKg }
 * FlightSummary = Flight without soldSeats (lighter list rows).
 */

export const SORT_FIELDS = ["departure", "price", "duration", "flightNumber", "distance"];
export const PAGE_SIZES = [10, 20, 50];
export const TIMES_OF_DAY = ["night", "morning", "day", "evening"]; // 0–6, 6–12, 12–18, 18–24
export const TERMINALS = ["D", "I"];
export { REGIONS, STATUSES };

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}
export class NotFoundError extends ApiError {
  constructor(id) {
    super(`Flight "${id}" was not found`, 404);
    this.name = "NotFoundError";
  }
}
export class NetworkError extends ApiError {
  constructor() {
    super("No connection to the flights server", 0);
    this.name = "NetworkError";
  }
}

// "Slow network" mode (Settings) makes delays long and random, so answers can come back
// in a different order than requests were sent — useful to show the stale-response protection.
const config = { slowNetwork: false, minDelay: 250, maxDelay: 650 };
export function configureApi(patch) {
  Object.assign(config, patch);
}

function networkDelay(signal) {
  const [min, max] = config.slowNetwork ? [200, 2200] : [config.minDelay, config.maxDelay];
  const ms = min + Math.random() * (max - min);
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Request aborted", "AbortError"));
    const timer = setTimeout(() => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) reject(new NetworkError());
      else resolve();
    }, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Request aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

// ---------- query parameters ----------
const list = (value) =>
  String(value ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

const positiveNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
};

// Accepts URLSearchParams or a plain object; unknown or invalid values are ignored (like a tolerant server).
export function normalizeParams(input = {}) {
  const get = (key) => (input instanceof URLSearchParams ? input.get(key) : input[key]);
  const sort = SORT_FIELDS.includes(get("sort")) ? get("sort") : "departure";
  const pageSize = PAGE_SIZES.includes(Number(get("pageSize"))) ? Number(get("pageSize")) : 10;
  return {
    q: String(get("q") ?? "").trim().slice(0, 60),
    airline: list(get("airline")),
    region: list(get("region")).filter((region) => REGIONS.includes(region)),
    status: list(get("status")).filter((status) => STATUSES.includes(status)),
    terminal: TERMINALS.includes(get("terminal")) ? get("terminal") : "",
    date: /^\d{4}-\d{2}-\d{2}$/.test(get("date") ?? "") ? get("date") : "",
    maxPrice: positiveNumber(get("maxPrice")),
    minSeats: positiveNumber(get("minSeats")),
    time: TIMES_OF_DAY.includes(get("time")) ? get("time") : "",
    past: get("past") === "1" || get("past") === true,
    sort,
    order: get("order") === "desc" ? "desc" : "asc",
    page: Math.max(1, Math.floor(positiveNumber(get("page")) ?? 1)),
    pageSize,
  };
}

const normalizeText = (text) => text.toLowerCase().replaceAll(" ", "");

function matchesSearch(flight, q) {
  if (!q) return true;
  const needle = normalizeText(q);
  const haystack = [
    flight.flightNumber,
    flight.airline.name,
    flight.destination.iata,
    flight.destination.country,
    ...Object.values(flight.destination.name),
  ].map(normalizeText);
  return haystack.some((text) => text.includes(needle));
}

function hourInAlmaty(iso) {
  return (new Date(iso).getUTCHours() + 5) % 24;
}

function timeOfDay(flight) {
  const hour = hourInAlmaty(flight.scheduledDeparture);
  return TIMES_OF_DAY[Math.floor(hour / 6)];
}

const SORTERS = {
  departure: (a, b) => a.estimatedDeparture.localeCompare(b.estimatedDeparture),
  price: (a, b) => a.prices.economy - b.prices.economy,
  duration: (a, b) => a.durationMin - b.durationMin,
  flightNumber: (a, b) => a.flightNumber.localeCompare(b.flightNumber, "en", { numeric: true }),
  distance: (a, b) => a.distanceKm - b.distanceKm,
};

const withStatus = (flight, now) => ({ ...flight, status: statusAt(flight, now) });
const toSummary = (flight) => {
  const summary = { ...flight };
  delete summary.soldSeats;
  return summary;
};

// The "server" side of GET /flights — pure, so it is unit-tested without delays.
export function queryFlights(input, now = Date.now()) {
  const params = normalizeParams(input);
  const filtered = flightsInWindow(now)
    .map((flight) => withStatus(flight, now))
    .filter(
      (flight) =>
        matchesSearch(flight, params.q) &&
        (!params.airline.length || params.airline.includes(flight.airline.code)) &&
        (!params.region.length || params.region.includes(flight.destination.region)) &&
        (!params.status.length || params.status.includes(flight.status)) &&
        (!params.terminal || flight.terminal === params.terminal) &&
        (!params.date || flight.date === params.date) &&
        (!params.maxPrice || flight.prices.economy <= params.maxPrice) &&
        (!params.minSeats || flight.seatsAvailable >= params.minSeats) &&
        (!params.time || timeOfDay(flight) === params.time) &&
        (params.past || params.date || new Date(flight.estimatedDeparture).getTime() > now - 2 * 3600_000),
    );

  const direction = params.order === "desc" ? -1 : 1;
  const sorter = SORTERS[params.sort];
  filtered.sort((a, b) => direction * sorter(a, b) || SORTERS.departure(a, b));

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const page = Math.min(params.page, totalPages);
  const start = (page - 1) * params.pageSize;
  return {
    items: filtered.slice(start, start + params.pageSize).map(toSummary),
    total,
    page,
    pageSize: params.pageSize,
    totalPages,
    dates: windowDates(now),
  };
}

// ---------- the public async API ----------
// In "slow network" mode every request is written to the console, so the defense can show
// what happens while typing fast: old requests are cancelled, only the latest answer is used.
let requestCounter = 0;
function logRequest(params, signal) {
  if (!config.slowNetwork) return () => {};
  const id = ++requestCounter;
  const started = performance.now();
  const label = `#${id} q="${params.q ?? ""}"`;
  console.info(`[Flights API] → ${label} sent`);
  signal?.addEventListener("abort", () => console.info(`[Flights API] ✕ ${label} cancelled (a newer request replaced it)`), { once: true });
  return () => console.info(`[Flights API] ← ${label} answered after ${Math.round(performance.now() - started)} ms`);
}

export async function getFlights(params, { signal } = {}) {
  const answered = logRequest(params instanceof URLSearchParams ? Object.fromEntries(params) : params, signal);
  await networkDelay(signal);
  answered();
  return queryFlights(params);
}

export async function getFlightById(id, { signal } = {}) {
  await networkDelay(signal);
  const flight = flightById(id);
  if (!flight) throw new NotFoundError(id);
  return withStatus(flight, Date.now());
}

// Several flights at once (favorites, bookings, trip legs). Unknown ids are skipped.
export async function getFlightsByIds(ids, { signal } = {}) {
  await networkDelay(signal);
  const now = Date.now();
  return ids.map(flightById).filter(Boolean).map((flight) => withStatus(flight, now));
}

// GET /stats/airport — the "server" counts everything; the client only draws it.
export function airportStats(date, now = Date.now()) {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(date ?? "") ? date : windowDates(now)[WINDOW_TODAY_INDEX];
  const flights = flightsInWindow(now)
    .filter((flight) => flight.date === day)
    .map((flight) => withStatus(flight, now));
  const count = (key) =>
    flights.reduce((acc, flight) => {
      const value = key(flight);
      acc[value] = (acc[value] ?? 0) + 1;
      return acc;
    }, {});
  const late = flights.filter((flight) => flight.delayMin > 0 && !flight.cancelled);
  const byHour = Array.from({ length: 24 }, () => 0);
  for (const flight of flights) byHour[hourInAlmaty(flight.scheduledDeparture)] += 1;
  return {
    date: day,
    total: flights.length,
    delayed: late.length,
    cancelled: flights.filter((flight) => flight.cancelled).length,
    averageDelayMin: late.length ? Math.round(late.reduce((sum, flight) => sum + flight.delayMin, 0) / late.length) : 0,
    seatsAvailable: flights.reduce((sum, flight) => sum + flight.seatsAvailable, 0),
    byStatus: count((flight) => flight.status),
    byRegion: count((flight) => flight.destination.region),
    byAirline: count((flight) => flight.airline.code),
    byHour,
    dates: windowDates(now),
  };
}

export async function getAirportStats(date, { signal } = {}) {
  await networkDelay(signal);
  return airportStats(date);
}

// Next departures for the board on the Home page (no network delay: shown instantly, ticking).
export function upcomingDepartures(count = 8, now = Date.now()) {
  return flightsInWindow(now)
    .filter((flight) => new Date(flight.estimatedDeparture).getTime() > now - 10 * 60_000)
    .sort(SORTERS.departure)
    .slice(0, count)
    .map((flight) => toSummary(withStatus(flight, now)));
}
