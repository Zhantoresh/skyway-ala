import { describe, expect, it } from "vitest";
import { validateSignup, passwordChecks } from "./password.js";
import { cleanTrip, validateTrip } from "./trip.js";

describe("trip validation", () => {
  it("accepts a correct trip", () => {
    expect(validateTrip({ title: "Istanbul with friends", startDate: "2026-12-10", endDate: "2026-12-14", budget: "300000" })).toEqual({});
  });
  it("rejects bad values", () => {
    const errors = validateTrip({ title: "a", startDate: "2026-12-10", endDate: "2026-12-01", budget: "-5", note: "x".repeat(501) });
    expect(Object.keys(errors).sort()).toEqual(["budget", "endDate", "note", "title"]);
  });
  it("cleans numbers and spaces", () => {
    expect(cleanTrip({ title: "  Trip ", startDate: "2026-12-10", endDate: "2026-12-11", budget: "1500.4" })).toMatchObject({ title: "Trip", budget: 1500, status: "planning" });
  });
});

describe("signup validation", () => {
  it("needs 8+ chars, a number and a special character", () => {
    expect(passwordChecks("abcdefgh")).toEqual({ length: true, number: false, special: false });
    expect(passwordChecks("abcdef1!")).toEqual({ length: true, number: true, special: true });
  });
  it("checks e-mail and confirmation", () => {
    const errors = validateSignup({ displayName: "Zh", email: "bad@", password: "abcdef1!", confirm: "abcdef1?" });
    expect(errors).toEqual({ email: "validation.email", confirm: "validation.confirm" });
  });
});
