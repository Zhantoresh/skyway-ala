import { describe, expect, it } from "vitest";
import { buildIcs, googleCalendarUrl, tripEvent } from "./calendar.js";

describe("calendar export", () => {
  it("builds a valid iCalendar file", () => {
    const ics = buildIcs([tripEvent({ id: "t1", title: "Istanbul, friends", startDate: "2026-12-10", endDate: "2026-12-12", note: "" })]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261210");
    expect(ics).toContain("DTEND;VALUE=DATE:20261213");
    expect(ics).toContain("SUMMARY:🧳 Istanbul\\, friends");
  });
  it("makes a Google Calendar template link", () => {
    const url = googleCalendarUrl({ title: "KC 911", start: "2026-12-10T03:05:00.000Z", end: "2026-12-10T09:00:00.000Z" });
    expect(url).toContain("action=TEMPLATE");
    expect(url).toContain("dates=20261210T030500Z%2F20261210T090000Z");
  });
});
