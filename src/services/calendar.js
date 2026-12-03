// Calendar export without OAuth:
//   - "Add to Google Calendar" opens Google's event template with the flight already filled in
//   - .ics file (iCalendar) — imports into Google Calendar, Apple Calendar, Outlook
const stamp = (iso) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const dateOnly = (isoDate) => isoDate.replaceAll("-", "");
const escape = (text) => String(text).replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

export function googleCalendarUrl({ title, start, end, details = "", location = "", allDay = false }) {
  const dates = allDay ? `${dateOnly(start)}/${dateOnly(end)}` : `${stamp(start)}/${stamp(end)}`;
  const params = new URLSearchParams({ action: "TEMPLATE", text: title, dates, details, location });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export function buildIcs(events) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SkyWay ALA//Trips//EN", "CALSCALE:GREGORIAN"];
  for (const event of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@skyway-ala`,
      `DTSTAMP:${stamp(new Date().toISOString())}`,
      event.allDay ? `DTSTART;VALUE=DATE:${dateOnly(event.start)}` : `DTSTART:${stamp(event.start)}`,
      event.allDay ? `DTEND;VALUE=DATE:${dateOnly(event.end)}` : `DTEND:${stamp(event.end)}`,
      `SUMMARY:${escape(event.title)}`,
      `DESCRIPTION:${escape(event.details ?? "")}`,
      `LOCATION:${escape(event.location ?? "")}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadIcs(events, fileName = "skyway-ala.ics") {
  const blob = new Blob([buildIcs(events)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), { href: url, download: fileName });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function flightEvent(flight, cityLabel, seat = "") {
  return {
    id: `${flight.id}${seat ? `-${seat}` : ""}`,
    title: `✈ ${flight.flightNumber} ALA → ${flight.destination.iata} (${cityLabel})`,
    start: flight.estimatedDeparture ?? flight.departure,
    end: flight.estimatedArrival ?? new Date(new Date(flight.departure).getTime() + 3 * 3600_000).toISOString(),
    details: `${flight.flightNumber}${seat ? `, seat ${seat}` : ""}${flight.gate ? `, gate ${flight.gate}` : ""}. SkyWay ALA`,
    location: "Almaty International Airport (ALA)",
  };
}

// trips are all-day events; the end date in iCalendar is exclusive
export function tripEvent(trip) {
  const end = new Date(`${trip.endDate}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  return { id: trip.id, title: `🧳 ${trip.title}`, start: trip.startDate, end: end.toISOString().slice(0, 10), details: trip.note ?? "", allDay: true };
}
