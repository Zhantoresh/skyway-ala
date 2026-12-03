import { Link } from "react-router";
import { cityName, formatDateTime } from "../../i18n/format.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { DESTINATIONS } from "../../services/api/data/places.js";
import { checkInState } from "../../services/booking.js";
import { useNow } from "../../hooks/useNow.js";

// "Your next flight" strip on Home for a signed-in passenger with a booking.
export default function NextFlight({ booking }) {
  const { t, language } = useTranslation();
  const now = useNow(60_000);
  const destination = { iata: booking.destination, ...DESTINATIONS[booking.destination] };
  const checkIn = checkInState(booking, now);
  return (
    <Link to={`/profile/bookings/${booking.id}`} className="next-flight">
      <span className="next-flight__label">{t("home.nextFlight")}</span>
      <span className="next-flight__route">
        ALA <span aria-hidden="true">→</span> {booking.destination}
      </span>
      <span className="next-flight__city">{cityName(destination, language)}</span>
      <span className="next-flight__meta">
        {booking.flightNumber}, {formatDateTime(booking.departure, language)}, {t("booking.seat")} {booking.seat}
      </span>
      <span className={`next-flight__checkin is-${checkIn}`}>{t(`checkin.${checkIn}`)}</span>
    </Link>
  );
}
