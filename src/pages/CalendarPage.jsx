import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router";
import Icon from "../components/ui/Icon.jsx";
import { formatMonth, formatTime } from "../i18n/format.js";
import { useAuth } from "../hooks/useAuth.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { addDays, almatyDate } from "../services/api/data/schedule.js";
import { downloadIcs, flightEvent, tripEvent } from "../services/calendar.js";
import { proposeChange } from "../services/firebase/trips.js";
import { roleOf } from "../services/schemas/trip.js";
import { selectActiveBookings } from "../store/bookingsSlice.js";
import { toastAdded } from "../store/toastsSlice.js";
import { moveTrip, selectTrips } from "../store/tripsSlice.js";

const daysBetween = (from, to) => Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86_400_000);
const monthStart = (isoDate) => `${isoDate.slice(0, 7)}-01`;
function shiftMonth(isoMonthStart, delta) {
  const date = new Date(`${isoMonthStart}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 10);
}

/**
 * Month calendar of trips and booked flights.
 * Drag a trip to another day: the organizer moves it at once; a companion's drag becomes a proposal
 * the organizer accepts or rejects. Keyboard users: select a trip, then the ← / → buttons.
 */
export default function CalendarPage() {
  const { t, language } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const trips = useSelector(selectTrips);
  const bookings = useSelector(selectActiveBookings);
  const today = almatyDate();
  const [month, setMonth] = useState(monthStart(today));
  const [dragged, setDragged] = useState(null);
  const [selected, setSelected] = useState(null);
  useDocumentTitle(t("nav.calendar"));

  // 6 weeks starting on the Monday before the 1st
  const cells = useMemo(() => {
    const first = new Date(`${month}T00:00:00Z`);
    const offset = (first.getUTCDay() + 6) % 7;
    const start = addDays(month, -offset);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [month]);

  const flightsByDay = useMemo(() => {
    const map = {};
    for (const booking of bookings) {
      const day = almatyDate(new Date(booking.departure).getTime());
      (map[day] ??= []).push(booking);
    }
    return map;
  }, [bookings]);

  async function moveTo(trip, newStart) {
    const length = daysBetween(trip.startDate, trip.endDate);
    const newEnd = addDays(newStart, length);
    if (newStart === trip.startDate) return;
    const role = roleOf(trip, user.uid);
    if (role === "organizer") {
      dispatch(moveTrip({ tripId: trip.id, startDate: newStart, endDate: newEnd }));
    } else if (role === "companion") {
      try {
        await proposeChange(trip.id, user, { startDate: newStart, endDate: newEnd }, t("calendar.dragProposal"));
        dispatch(toastAdded({ kind: "success", key: "proposals.sent" }));
      } catch {
        dispatch(toastAdded({ kind: "error", key: "errors.saveFailed" }));
      }
    } else {
      dispatch(toastAdded({ kind: "error", key: "calendar.viewerCannot" }));
    }
  }

  const selectedTrip = trips.find((trip) => trip.id === selected);
  const weekdays = cells.slice(0, 7).map((day) => new Intl.DateTimeFormat(language, { weekday: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`)));

  function exportAll() {
    const events = [
      ...trips.map(tripEvent),
      ...bookings.map((b) => flightEvent({ ...b, id: b.id, flightNumber: b.flightNumber, destination: { iata: b.destination } }, b.destination, b.seat)),
    ];
    downloadIcs(events, "skyway-ala-calendar.ics");
  }

  return (
    <div className="calendar-page">
      <header className="page-head">
        <div>
          <h1>{t("calendar.title")}</h1>
          <p className="page-head__sub">{t("calendar.subtitle")}</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={exportAll} disabled={!trips.length && !bookings.length}>
          <Icon name="download" size={18} /> {t("calendar.exportAll")}
        </button>
      </header>

      <div className="cal-head">
        <button type="button" className="btn btn--ghost btn--icon" onClick={() => setMonth(shiftMonth(month, -1))} aria-label={t("calendar.prev")}>
          <Icon name="chevronLeft" />
        </button>
        <h2 className="cal-head__month" aria-live="polite">
          {formatMonth(month, language)}
        </h2>
        <button type="button" className="btn btn--ghost btn--icon" onClick={() => setMonth(shiftMonth(month, 1))} aria-label={t("calendar.next")}>
          <Icon name="chevronRight" />
        </button>
        <button type="button" className="btn btn--ghost btn--small" onClick={() => setMonth(monthStart(today))}>
          {t("common.today")}
        </button>
      </div>

      {selectedTrip && (
        <div className="cal-move" role="group" aria-label={t("calendar.move")}>
          <span>
            {t("calendar.selected")} <strong>{selectedTrip.title}</strong>
          </span>
          <button type="button" className="btn btn--ghost btn--small" onClick={() => moveTo(selectedTrip, addDays(selectedTrip.startDate, -1))}>
            ← {t("calendar.dayEarlier")}
          </button>
          <button type="button" className="btn btn--ghost btn--small" onClick={() => moveTo(selectedTrip, addDays(selectedTrip.startDate, 1))}>
            {t("calendar.dayLater")} →
          </button>
          <Link to={`/trips/${selectedTrip.id}`} className="btn btn--ghost btn--small">
            {t("calendar.open")}
          </Link>
          <button type="button" className="btn btn--ghost btn--icon" onClick={() => setSelected(null)} aria-label={t("common.close")}>
            <Icon name="close" size={18} />
          </button>
        </div>
      )}

      <div className="cal" role="grid" aria-label={formatMonth(month, language)}>
        {weekdays.map((name) => (
          <div key={name} className="cal__weekday" role="columnheader">
            {name}
          </div>
        ))}
        {cells.map((day) => {
          const dayTrips = trips.filter((trip) => trip.startDate <= day && trip.endDate >= day);
          const dayFlights = flightsByDay[day] ?? [];
          return (
            <div
              key={day}
              role="gridcell"
              className={`cal__day ${day.slice(0, 7) !== month.slice(0, 7) ? "is-other" : ""} ${day === today ? "is-today" : ""} ${dragged ? "is-droppable" : ""}`}
              onDragOver={(event) => {
                if (dragged) event.preventDefault();
              }}
              onDrop={(event) => {
                event.preventDefault();
                const trip = trips.find((item) => item.id === dragged);
                setDragged(null);
                if (trip) moveTo(trip, day);
              }}
            >
              <span className="cal__date">{Number(day.slice(8))}</span>
              {dayTrips.map((trip) => {
                const isStart = trip.startDate === day;
                const role = roleOf(trip, user.uid);
                return (
                  <button
                    key={trip.id}
                    type="button"
                    draggable={role !== "viewer"}
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/plain", trip.id);
                      setDragged(trip.id);
                    }}
                    onDragEnd={() => setDragged(null)}
                    onClick={() => setSelected(trip.id)}
                    className={`cal__trip cal__trip--${role} ${isStart ? "is-start" : "is-cont"} ${selected === trip.id ? "is-selected" : ""}`}
                    title={trip.title}
                  >
                    {isStart || day.endsWith("-01") || cells.indexOf(day) % 7 === 0 ? trip.title : " "}
                  </button>
                );
              })}
              {dayFlights.map((booking) => (
                <Link key={booking.id} to={`/profile/bookings/${booking.id}`} className="cal__flight">
                  <Icon name="departures" size={14} /> {formatTime(booking.departure, language)} {booking.flightNumber}
                </Link>
              ))}
            </div>
          );
        })}
      </div>
      <p className="muted small">{t("calendar.help")}</p>
    </div>
  );
}
