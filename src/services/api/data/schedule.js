import { AIRCRAFT, seatCount, seatsOf } from "./aircraft.js";
import { AIRLINES, DESTINATIONS, ORIGIN, distanceKm } from "./places.js";
import { ROUTES } from "./routes.js";

// Generates concrete flights from the weekly timetable.
// Everything is deterministic: the same date always gives the same flights, gates, delays and
// prices, so a flight id like "KC911-20261205" can be rebuilt at any time (details page,
// bookings made a week ago) without storing the schedule anywhere.

export const ALMATY_OFFSET = "+05:00"; // Kazakhstan uses UTC+5 everywhere since March 2024
export const WINDOW_PAST_DAYS = 1; // yesterday is still shown (arrivals, history)
export const WINDOW_FUTURE_DAYS = 13; // two weeks ahead

// ---------- seeded random ----------
function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// mulberry32: small, fast, good enough for fake data
export function seededRandom(seedText) {
  let seed = hashString(seedText);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- dates in Almaty time ----------
// "2026-12-05" — the calendar date in Almaty for a moment in time
export function almatyDate(time = Date.now()) {
  // fixed offset: does not depend on the browser's time zone database
  return new Date(new Date(time).getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10);
}

export function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// 1 = Monday … 7 = Sunday
function weekday(isoDate) {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

export function windowDates(now = Date.now()) {
  const today = almatyDate(now);
  const dates = [];
  for (let offset = -WINDOW_PAST_DAYS; offset <= WINDOW_FUTURE_DAYS; offset += 1) dates.push(addDays(today, offset));
  return dates;
}

// ---------- one flight ----------
const GATES = { D: ["1", "2", "3", "4", "5", "6"], I: ["11", "12", "13", "14", "15", "16", "17", "18", "21", "22"] };

function roundTo(value, step) {
  return Math.round(value / step) * step;
}

function buildFlight(route, isoDate) {
  const [airlineCode, number, iata, time, , aircraftCode] = route;
  const destination = DESTINATIONS[iata];
  const random = seededRandom(`${airlineCode}${number}-${isoDate}`);
  const domestic = destination.region === "domestic";
  const distance = distanceKm(ORIGIN, destination);
  const aircraft = AIRCRAFT[aircraftCode];

  // flight time: cruise + 30 min for taxi/climb/descent, rounded to 5 min
  const durationMin = roundTo((distance / aircraft.speedKmh) * 60 + 30, 5);

  // most flights leave on time; some are late; very few are cancelled
  const roll = random();
  let delayMin = 0;
  let cancelled = false;
  if (roll < 0.015) cancelled = true;
  else if (roll < 0.1) delayMin = roundTo(45 + random() * 135, 5);
  else if (roll < 0.24) delayMin = roundTo(10 + random() * 30, 5);

  const terminal = domestic ? "D" : "I";
  const gate = GATES[terminal][Math.floor(random() * GATES[terminal].length)];
  const deskStart = 1 + Math.floor(random() * 30);

  const scheduled = new Date(`${isoDate}T${time}:00${ALMATY_OFFSET}`);
  const estimated = new Date(scheduled.getTime() + delayMin * 60_000);
  const arrival = new Date(estimated.getTime() + durationMin * 60_000);

  // price in tenge: distance-based fare, low-cost discount, small daily variation
  const airlineFactor = airlineCode === "FS" ? 0.72 : airlineCode === "KC" ? 1.08 : 1;
  const base = (14000 + distance * 19) * airlineFactor * (0.85 + random() * 0.4);
  const economy = roundTo(base, 100);
  const business = roundTo(base * 3.1, 100);

  // seats already sold before the app (the rest can be booked in the app)
  const totalSeats = seatCount(aircraftCode);
  const soldShare = 0.45 + random() * 0.5;
  const allSeats = seatsOf(aircraftCode);
  const soldSeats = allSeats.filter(() => random() < soldShare).map((seat) => seat.id);

  return {
    id: `${airlineCode}${number}-${isoDate.replaceAll("-", "")}`,
    flightNumber: `${airlineCode} ${number}`,
    airline: AIRLINES[airlineCode],
    origin: { iata: ORIGIN.iata, name: ORIGIN.name },
    destination: { iata, ...destination },
    date: isoDate,
    scheduledDeparture: scheduled.toISOString(),
    estimatedDeparture: estimated.toISOString(),
    estimatedArrival: arrival.toISOString(),
    delayMin,
    cancelled,
    durationMin,
    distanceKm: distance,
    aircraft: { code: aircraftCode, name: aircraft.name },
    terminal,
    gate: `${terminal === "D" ? "D" : "A"}${gate}`,
    checkInDesks: `${deskStart}–${deskStart + 3}`,
    prices: { economy, business, currency: "KZT" },
    totalSeats,
    soldSeats,
    seatsAvailable: totalSeats - soldSeats.length,
    baggage: { cabinKg: airlineCode === "FS" ? 3 : 8, checkedKg: airlineCode === "FS" ? 0 : domestic ? 20 : 23 },
    co2Kg: Math.round(distance * 0.09),
    onTimeRate: Math.round(70 + random() * 28),
  };
}

// ---------- status changes with time ----------
// scheduled → checkin (3 h before) → boarding (40 min) → final call (15 min) → departed → landed
// "delayed" replaces scheduled/checkin when the flight is 15+ minutes late.
export const STATUSES = ["scheduled", "checkin", "boarding", "final", "delayed", "departed", "landed", "cancelled"];

export function statusAt(flight, now = Date.now()) {
  if (flight.cancelled) return "cancelled";
  const departure = new Date(flight.estimatedDeparture).getTime();
  const minutesLeft = (departure - now) / 60_000;
  if (minutesLeft <= -flight.durationMin) return "landed";
  if (minutesLeft <= 0) return "departed";
  if (minutesLeft <= 15) return "final";
  if (minutesLeft <= 40) return "boarding";
  if (flight.delayMin >= 15) return "delayed";
  if (minutesLeft <= 180) return "checkin";
  return "scheduled";
}

// ---------- the whole schedule ----------
const dayCache = new Map();

export function flightsOfDate(isoDate) {
  if (!dayCache.has(isoDate)) {
    const day = weekday(isoDate);
    const flights = ROUTES.filter((route) => route[4].includes(String(day))).map((route) => buildFlight(route, isoDate));
    if (dayCache.size > 60) dayCache.clear();
    dayCache.set(isoDate, flights);
  }
  return dayCache.get(isoDate);
}

export function flightsInWindow(now = Date.now()) {
  return windowDates(now).flatMap(flightsOfDate);
}

// "KC911-20261205" → the flight, or null when no such flight exists that day
export function flightById(id) {
  const match = /^([A-Z0-9]{2})(\d{2,4})-(\d{4})(\d{2})(\d{2})$/.exec(String(id));
  if (!match) return null;
  const [, airline, number, year, month, day] = match;
  const isoDate = `${year}-${month}-${day}`;
  if (Number.isNaN(new Date(`${isoDate}T00:00:00Z`).getTime())) return null;
  return flightsOfDate(isoDate).find((flight) => flight.flightNumber === `${airline} ${number}`) ?? null;
}
