import { useSelector } from "react-redux";
import { Link } from "react-router";
import Icon from "../components/ui/Icon.jsx";
import { formatDateTime } from "../i18n/format.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useOnlineStatus } from "../hooks/useOnlineStatus.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { selectActiveBookings } from "../store/bookingsSlice.js";

// What still works without a connection (the app shell, saved pages, boarding passes).
export default function OfflinePage() {
  const { t, language } = useTranslation();
  const online = useOnlineStatus();
  const bookings = useSelector(selectActiveBookings);
  useDocumentTitle(t("offline.title"));
  return (
    <div className="offline-page">
      <div className="offline-page__sign">
        <Icon name="offline" size={40} />
      </div>
      <h1>{online ? t("offline.titleOnline") : t("offline.title")}</h1>
      <p className="page-head__sub">{t("offline.text")}</p>
      <ul className="offline-page__list">
        <li>{t("offline.works.board")}</li>
        <li>{t("offline.works.pages")}</li>
        <li>{t("offline.works.passes")}</li>
        <li>{t("offline.works.changes")}</li>
      </ul>
      {bookings.length > 0 && (
        <>
          <h2 className="section-title">{t("offline.passes")}</h2>
          <ul className="booking-list">
            {bookings.map((booking) => (
              <li key={booking.id}>
                <Link className="booking-row" to={`/profile/bookings/${booking.id}`}>
                  <span className="booking-row__route">ALA → {booking.destination}</span>
                  <span>{booking.flightNumber}</span>
                  <span className="muted">{formatDateTime(booking.departure, language)}</span>
                  <span className="booking-row__seat">{booking.seat}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="form__actions">
        <Link to="/" className="btn btn--primary">
          {t("common.home")}
        </Link>
        <Link to="/flights" className="btn btn--ghost">
          {t("home.signs.departures")}
        </Link>
      </div>
    </div>
  );
}
