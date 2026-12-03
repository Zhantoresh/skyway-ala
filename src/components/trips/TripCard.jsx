import { Link } from "react-router";
import { cityName, formatIsoDate } from "../../i18n/format.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { DESTINATIONS } from "../../services/api/data/places.js";
import Price from "../ui/Price.jsx";

// A trip as a luggage tag: dates on the left, destination and people on the right.
export default function TripCard({ trip, role }) {
  const { t, language } = useTranslation();
  const destination = trip.destination ? { iata: trip.destination, ...DESTINATIONS[trip.destination] } : null;
  const members = Object.values(trip.members ?? {});
  const percent = trip.budget ? Math.min(100, Math.round((trip.spent / trip.budget) * 100)) : 0;
  return (
    <li className={`trip-tag trip-tag--${trip.status}`}>
      <Link to={`/trips/${trip.id}`} className="trip-tag__link">
        <span className="trip-tag__dates">
          <span>{formatIsoDate(trip.startDate, language)}</span>
          <span aria-hidden="true">↓</span>
          <span>{formatIsoDate(trip.endDate, language)}</span>
        </span>
        <span className="trip-tag__body">
          <span className="trip-tag__title">{trip.title}</span>
          <span className="trip-tag__meta">
            {destination ? `${cityName(destination, language)} (${destination.iata})` : t("trips.noDestination")}
          </span>
          <span className="trip-tag__people">
            {members.slice(0, 4).map((member, i) => (
              <span key={i} className="avatar avatar--small" title={member.name}>
                {member.name?.slice(0, 1).toUpperCase()}
              </span>
            ))}
            <span className="muted">{t("trips.people", { count: members.length })}</span>
          </span>
          {trip.budget > 0 && (
            <span className="trip-tag__budget">
              <span className="bar" aria-hidden="true">
                <span style={{ width: `${percent}%` }} />
              </span>
              <span className="muted small">
                <Price amount={trip.spent} /> / <Price amount={trip.budget} />
              </span>
            </span>
          )}
        </span>
        <span className="trip-tag__side">
          <span className={`role role--${role}`}>{t(`roles.${role}`)}</span>
          <span className="muted small">{t(`tripStatus.${trip.status}`)}</span>
          <span className="muted small">{t("trips.flights", { count: trip.legs?.length ?? 0 })}</span>
        </span>
      </Link>
    </li>
  );
}
