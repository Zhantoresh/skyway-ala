import { describe, expect, it } from "vitest";
import { flightsInWindow } from "./api/data/schedule.js";
import { bookingState, checkInState, seatMapFor, seatPrice } from "./booking.js";

const flight = flightsInWindow(new Date("2026-12-03T06:00:00Z").getTime()).find((f) => f.aircraft.code === "A321neo");

describe("seat map & price", () => {
  it("has every seat of the aircraft and aisles", () => {
    const { rows, seats } = seatMapFor(flight);
    expect(Object.keys(seats)).toHaveLength(flight.totalSeats);
    expect(rows.some((row) => row.cells.includes(null))).toBe(true);
    expect(seats["13A"]).toBeUndefined();
  });
  it("charges extras only in economy", () => {
    const { seats } = seatMapFor(flight);
    expect(seatPrice(flight, seats["1A"])).toMatchObject({ extra: 0, total: flight.prices.business });
    const window = seatPrice(flight, seats["20A"]);
    expect(window.reasons).toEqual(["window"]);
    expect(window.total).toBe(flight.prices.economy + 1500);
  });
});

describe("time rules", () => {
  const dep = new Date(flight.estimatedDeparture).getTime();
  it("closes booking 45 min before", () => {
    expect(bookingState({ ...flight, cancelled: false }, dep - 50 * 60e3)).toBe("open");
    expect(bookingState({ ...flight, cancelled: false }, dep - 40 * 60e3)).toBe("closed");
  });
  it("opens check-in 24 h before", () => {
    const booking = { status: "confirmed", checkedIn: false, departure: flight.estimatedDeparture };
    expect(checkInState(booking, dep - 30 * 3600e3)).toBe("early");
    expect(checkInState(booking, dep - 5 * 3600e3)).toBe("open");
    expect(checkInState(booking, dep - 30 * 60e3)).toBe("closed");
    expect(checkInState({ ...booking, checkedIn: true }, dep)).toBe("done");
  });
});
