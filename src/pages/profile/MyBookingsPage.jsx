import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router";
import Price from "../../components/ui/Price.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import StateMessage from "../../components/ui/StateMessage.jsx";
import { errorText } from "../../components/ui/errorText.js";
import { cityName, formatDateTime } from "../../i18n/format.js";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.js";
import { useNow } from "../../hooks/useNow.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { DESTINATIONS } from "../../services/api/data/places.js";
import { checkInState } from "../../services/booking.js";
import { selectBookings, selectBookingsStatus } from "../../store/bookingsSlice.js";

const TABS = ["upcoming", "past", "cancelled"];

export default function MyBookingsPage() {
  const { t, language } = useTranslation();
  const bookings = useSelector(selectBookings);
  const status = useSelector(selectBookingsStatus);
  const error = useSelector((state) => state.bookings.error);
  const now = useNow(60_000);
  const [tab, setTab] = useState("upcoming");
  useDocumentTitle(t("profile.tabs.bookings"));

  const shown = useMemo(() => {
    const isPast = (b) => new Date(b.departure).getTime() < now - 3600_000;
    if (tab === "cancelled") return bookings.filter((b) => b.status === "cancelled");
    if (tab === "past") return bookings.filter((b) => b.status === "confirmed" && isPast(b)).reverse();
    return bookings.filter((b) => b.status === "confirmed" && !isPast(b));
  }, [bookings, tab, now]);

  return (
    <section aria-labelledby="bookings-title">
      <h2 id="bookings-title" className="visually-hidden">
        {t("profile.tabs.bookings")}
      </h2>
      <div className="tabs" role="tablist">
        {TABS.map((item) => (
          <button key={item} type="button" role="tab" aria-selected={tab === item} className={tab === item ? "is-on" : ""} onClick={() => setTab(item)}>
            {t(`bookings.tabs.${item}`)}
          </button>
        ))}
      </div>
      {status === "loading" || status === "idle" ? (
        <Skeleton rows={3} height={80} />
      ) : status === "error" ? (
        <StateMessage kind="error" text={errorText(error, t)} />
      ) : shown.length === 0 ? (
        <StateMessage
          kind="empty"
          icon="ticket"
          title={t(`bookings.empty.${tab}`)}
          action={
            <Link to="/flights" className="btn btn--primary">
              {t("home.signs.departures")}
            </Link>
          }
        />
      ) : (
        <ul className="booking-list">
          {shown.map((booking) => {
            const checkIn = checkInState(booking, now);
            const place = { iata: booking.destination, ...DESTINATIONS[booking.destination] };
            return (
              <li key={booking.id}>
                <Link to={`/profile/bookings/${booking.id}`} className="booking-row">
                  <span className="booking-row__route">ALA → {booking.destination}</span>
                  <span className="booking-row__city">{cityName(place, language)}</span>
                  <span>{booking.flightNumber}</span>
                  <span className="muted">{formatDateTime(booking.departure, language)}</span>
                  <span className="booking-row__seat">
                    {booking.seat} <small>{t(`cabin.${booking.cabin}`)}</small>
                  </span>
                  <Price amount={booking.price} />
                  <span className={`checkin-tag is-${checkIn}`}>{t(`checkin.${checkIn}`)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
