import { AIRCRAFT } from "./api/data/aircraft.js";

// Pure booking rules (no React, no Firebase) — unit-tested in booking.test.js.

// Seat map of a flight:
//   rows  [{ row, cabin, exit, cells: [{ id, letter, window } | null (aisle)] }]
//   seats { "12C": { id, row, letter, cabin, exit, window } }
export function seatMapFor(flight) {
  const aircraft = AIRCRAFT[flight.aircraft.code];
  const rows = [];
  const seats = {};
  for (const { cabin, rows: [from, to], layout } of aircraft.cabins) {
    const letters = layout.replaceAll("|", "");
    for (let row = from; row <= to; row += 1) {
      if (row === 13) continue;
      const exit = cabin === "economy" && (row === from + 6 || row === from + 7);
      const front = cabin === "economy" && row <= from + 2;
      const cells = layout.split("").map((char) => {
        if (char === "|") return null;
        const seat = { id: `${row}${char}`, row, letter: char, cabin, exit, front, window: char === letters[0] || char === letters.at(-1) };
        seats[seat.id] = seat;
        return seat;
      });
      rows.push({ row, cabin, exit, cells });
    }
  }
  return { rows, seats };
}

// Seat price: cabin fare + extra for the seats passengers like more.
export const SEAT_EXTRAS = { front: 3500, exit: 6000, window: 1500 };

export function seatPrice(flight, seat) {
  const base = seat.cabin === "business" ? flight.prices.business : flight.prices.economy;
  const reasons = seat.cabin === "business" ? [] : ["front", "exit", "window"].filter((reason) => seat[reason]);
  const extra = reasons.reduce((sum, reason) => sum + SEAT_EXTRAS[reason], 0);
  return { base, extra, total: base + extra, reasons };
}

// Booking is possible until 45 minutes before departure.
export function bookingState(flight, now = Date.now()) {
  if (flight.cancelled) return "cancelled";
  const left = new Date(flight.estimatedDeparture).getTime() - now;
  return left < 45 * 60_000 ? "closed" : "open";
}

// Online check-in: opens 24 h before, closes 1 h before departure.
export function checkInState(booking, now = Date.now()) {
  if (booking.status !== "confirmed") return "cancelled";
  if (booking.checkedIn) return "done";
  const left = new Date(booking.departure).getTime() - now;
  if (left > 24 * 3600_000) return "early";
  if (left < 60 * 60_000) return "closed";
  return "open";
}

// Boarding group by seat: business first, then back rows to front.
export function boardingGroup(seat) {
  const match = /^(\d+)/.exec(seat);
  const row = match ? Number(match[1]) : 0;
  if (row <= 7) return 1;
  return row >= 20 ? 2 : 3;
}
