import { Link } from "react-router";
import Price from "../../components/ui/Price.jsx";
import { formatDateTime } from "../../i18n/format.js";
import { useActivity } from "../../hooks/useActivity.js";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.js";
import { useFavorites } from "../../hooks/useFavorites.js";
import { useTranslation } from "../../hooks/useTranslation.js";

export default function ProfileOverview() {
  const { t, language } = useTranslation();
  const { events, totals } = useActivity();
  const { ids } = useFavorites();
  useDocumentTitle(t("nav.profile"));

  const stats = [
    { label: t("profile.stats.upcoming"), value: totals.upcoming, to: "/profile/bookings" },
    { label: t("profile.stats.bookings"), value: totals.bookings, to: "/profile/bookings" },
    { label: t("profile.stats.trips"), value: totals.trips, to: "/trips" },
    { label: t("profile.stats.saved"), value: ids.length, to: "/profile/favorites" },
  ];

  return (
    <div className="profile-overview">
      <ul className="stat-strip">
        {stats.map((stat) => (
          <li key={stat.label}>
            <Link to={stat.to}>
              <span className="stat-strip__value">{stat.value}</span>
              <span className="stat-strip__label">{stat.label}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link to="/dashboard">
            <span className="stat-strip__value">
              <Price amount={totals.spent} />
            </span>
            <span className="stat-strip__label">{t("profile.stats.spent")}</span>
          </Link>
        </li>
      </ul>

      <section className="panel" aria-labelledby="activity-title">
        <h2 id="activity-title" className="panel__title">
          {t("profile.activity")}
        </h2>
        {events.length === 0 ? (
          <p className="muted">
            {t("profile.noActivity")} <Link to="/flights">{t("home.signs.departures")}</Link>
          </p>
        ) : (
          <ol className="activity">
            {events.slice(0, 20).map((event) => (
              <li key={event.id} className={`activity__item activity__item--${event.kind}`}>
                <time>{formatDateTime(event.time, language)}</time>
                <span>
                  {event.booking ? (
                    <Link to={`/profile/bookings/${event.booking.id}`}>
                      {t(`profile.events.${event.kind}`, { flight: event.booking.flightNumber, seat: event.booking.seat })}
                    </Link>
                  ) : (
                    <Link to={`/trips/${event.trip.id}`}>{t(`profile.events.${event.kind}`, { trip: event.trip.title })}</Link>
                  )}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
