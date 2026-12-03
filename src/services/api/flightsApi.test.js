import { describe, expect, it } from "vitest";
import { flightById, flightsInWindow, statusAt } from "./data/schedule.js";
import { NotFoundError, getFlightById, normalizeParams, queryFlights, upcomingDepartures } from "./flightsApi.js";

const NOW = new Date("2026-12-03T06:00:00Z").getTime(); // 11:00 in Almaty

describe("schedule", () => {
  it("has 100+ flights in the window and unique ids", () => {
    const flights = flightsInWindow(NOW);
    expect(flights.length).toBeGreaterThan(100);
    expect(new Set(flights.map((f) => f.id)).size).toBe(flights.length);
  });

  it("is deterministic and rebuilds a flight from its id", () => {
    const [first] = flightsInWindow(NOW);
    expect(flightById(first.id)).toEqual(first);
    expect(flightById("XX000-20260101")).toBeNull();
    expect(flightById("garbage")).toBeNull();
  });

  it("moves through statuses with time", () => {
    const flight = { ...flightsInWindow(NOW)[0], cancelled: false, delayMin: 0 };
    const dep = new Date(flight.estimatedDeparture).getTime();
    expect(statusAt(flight, dep - 5 * 3600e3)).toBe("scheduled");
    expect(statusAt(flight, dep - 60 * 60e3)).toBe("checkin");
    expect(statusAt(flight, dep - 30 * 60e3)).toBe("boarding");
    expect(statusAt(flight, dep - 10 * 60e3)).toBe("final");
    expect(statusAt(flight, dep + 10 * 60e3)).toBe("departed");
    expect(statusAt(flight, dep + (flight.durationMin + 1) * 60e3)).toBe("landed");
  });
});

describe("GET /flights", () => {
  it("paginates on the server", () => {
    const page1 = queryFlights({ pageSize: "10", page: "1" }, NOW);
    const page2 = queryFlights({ pageSize: "10", page: "2" }, NOW);
    expect(page1.items).toHaveLength(10);
    expect(page1.total).toBeGreaterThan(100);
    expect(page2.items[0].id).not.toBe(page1.items[0].id);
    expect(page1.items[0].soldSeats).toBeUndefined();
  });

  it("searches in every language", () => {
    for (const q of ["Астана", "istanbul", "NQZ", "Ыстамбұл"]) {
      const { items, total } = queryFlights({ q }, NOW);
      expect(total).toBeGreaterThan(0);
      expect(items.every((f) => ["NQZ", "IST"].includes(f.destination.iata))).toBe(true);
    }
  });

  it("applies filters together", () => {
    const { items } = queryFlights({ airline: "KC", region: "europe", terminal: "I", pageSize: 50 }, NOW);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((f) => f.airline.code === "KC" && f.destination.region === "europe")).toBe(true);
    const cheap = queryFlights({ maxPrice: 40000, pageSize: 50 }, NOW).items;
    expect(cheap.every((f) => f.prices.economy <= 40000)).toBe(true);
  });

  it("sorts by price both ways", () => {
    const asc = queryFlights({ sort: "price", pageSize: 50 }, NOW).items.map((f) => f.prices.economy);
    const desc = queryFlights({ sort: "price", order: "desc", pageSize: 50 }, NOW).items.map((f) => f.prices.economy);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    expect(desc).toEqual([...desc].sort((a, b) => b - a));
  });

  it("ignores invalid params", () => {
    const params = normalizeParams({ pageSize: "999", sort: "hack", page: "-3", region: "mars" });
    expect(params).toMatchObject({ pageSize: 10, sort: "departure", page: 1, region: [] });
  });

  it("board shows the next departures", () => {
    const board = upcomingDepartures(8, NOW);
    expect(board).toHaveLength(8);
    expect(new Date(board[0].estimatedDeparture).getTime()).toBeGreaterThan(NOW - 10 * 60e3);
  });
});

describe("GET /flights/:id", () => {
  it("throws NotFoundError for a wrong id", async () => {
    await expect(getFlightById("NOPE")).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("GET /stats/airport", async () => {
  const { airportStats } = await import("./flightsApi.js");
  it("counts today's flights", () => {
    const stats = airportStats(undefined, NOW);
    expect(stats.total).toBeGreaterThan(10);
    expect(Object.values(stats.byRegion).reduce((a, b) => a + b, 0)).toBe(stats.total);
    expect(stats.byHour.reduce((a, b) => a + b, 0)).toBe(stats.total);
  });
});
