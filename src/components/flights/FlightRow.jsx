import { Link } from "react-router";
import { cityName, countryName, formatDuration, formatIsoDate, formatTime } from "../../i18n/format.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import Price from "../ui/Price.jsx";
import FavoriteButton from "./FavoriteButton.jsx";
import StatusBadge from "./StatusBadge.jsx";

// One departure in the list: a board row on wide screens, a compact card on phones (CSS grid areas).
export default function FlightRow({ flight }) {
  const { t, language } = useTranslation();
  const delayed = flight.delayMin > 0 && !flight.cancelled;
  return (
    <li className={`frow ${flight.cancelled ? "is-cancelled" : ""}`}>
      <Link to={`/flights/${flight.id}`} className="frow__link">
        <span className="frow__time">
          <span className={delayed ? "frow__old" : ""}>{formatTime(flight.scheduledDeparture, language)}</span>
          {delayed && <span className="frow__new">{formatTime(flight.estimatedDeparture, language)}</span>}
          <span className="frow__date">{formatIsoDate(flight.date, language)}</span>
        </span>
        <span className="frow__dest">
          <span className="frow__city">{cityName(flight.destination, language)}</span>
          <span className="frow__country">
            {flight.destination.iata}, {countryName(flight.destination.country, language)}
          </span>
        </span>
        <span className="frow__flight">
          <span className="airline-dot" style={{ "--airline": flight.airline.color }} aria-hidden="true" />
          <span>
            <span className="frow__number">{flight.flightNumber}</span>
            <span className="frow__airline">{flight.airline.name}</span>
          </span>
        </span>
        <span className="frow__gate">
          <span className="frow__gate-label">{t("flight.gate")}</span> {flight.gate}
          <span className="frow__duration">{formatDuration(flight.durationMin, t)}</span>
        </span>
        <span className="frow__status">
          <StatusBadge status={flight.status} delayMin={flight.delayMin} />
          <span className="frow__seats">{t("flight.seatsLeft", { count: flight.seatsAvailable })}</span>
        </span>
        <span className="frow__price">
          <span className="frow__from">{t("flight.from")}</span>
          <Price amount={flight.prices.economy} />
        </span>
      </Link>
      <FavoriteButton flight={flight} />
    </li>
  );
}
