import { Link, useLocation, useNavigate, useParams } from "react-router";
import CalendarButtons from "../components/flights/CalendarButtons.jsx";
import FavoriteButton from "../components/flights/FavoriteButton.jsx";
import FlightTimeline from "../components/flights/FlightTimeline.jsx";
import ShareFlight from "../components/flights/ShareFlight.jsx";
import StatusBadge from "../components/flights/StatusBadge.jsx";
import WeatherCard from "../components/flights/WeatherCard.jsx";
import Icon from "../components/ui/Icon.jsx";
import Price from "../components/ui/Price.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import StateMessage from "../components/ui/StateMessage.jsx";
import { errorText } from "../components/ui/errorText.js";
import { cityName, countryName, formatDuration, formatFullDate, formatTime } from "../i18n/format.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useFlight } from "../hooks/useFlights.js";
import { useNow } from "../hooks/useNow.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { statusAt } from "../services/api/data/schedule.js";
import { bookingState } from "../services/booking.js";
import { flightEvent } from "../services/calendar.js";

export default function FlightDetailsPage() {
  const { flightId } = useParams();
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const now = useNow(30_000);
  const { data, error, loading, fromCache, refetch } = useFlight(flightId);
  useDocumentTitle(data ? `${data.flightNumber} → ${cityName(data.destination, language)}` : t("flight.title"));

  const back = () => (location.key !== "default" ? navigate(-1) : navigate("/flights"));

  if (loading) return <Skeleton rows={4} height={120} />;
  if (error && !data) {
    const notFound = error.status === 404;
    return (
      <StateMessage
        kind={notFound ? "notFound" : error.name === "NetworkError" ? "offline" : "error"}
        title={notFound ? t("flight.notFound", { id: flightId }) : undefined}
        text={notFound ? t("flight.notFoundText") : errorText(error, t)}
        action={
          notFound ? (
            <Link to="/flights" className="btn btn--primary">
              {t("flight.toList")}
            </Link>
          ) : (
            <button type="button" className="btn btn--primary" onClick={refetch}>
              {t("common.retry")}
            </button>
          )
        }
      />
    );
  }

  // status changes with time even while the page is open
  const flight = { ...data, status: statusAt(data, now) };
  const city = cityName(flight.destination, language);
  const canBook = bookingState(flight, now) === "open";

  return (
    <article className="details">
      <button type="button" className="link-button back-link" onClick={back}>
        <Icon name="chevronLeft" size={18} /> {t("common.back")}
      </button>
      {fromCache && <p className="cache-note">{t("cache.offlineCopy")}</p>}

      <header className="pass">
        <div className="pass__main">
          <div className="pass__top">
            <span className="pass__airline">
              <span className="airline-dot" style={{ "--airline": flight.airline.color }} aria-hidden="true" />
              {flight.airline.name}
            </span>
            <StatusBadge status={flight.status} delayMin={flight.delayMin} />
          </div>
          <h1 className="pass__route">
            <span className="pass__iata">ALA</span>
            <span className="pass__plane" aria-hidden="true">
              <Icon name="departures" size={30} />
            </span>
            <span className="pass__iata">{flight.destination.iata}</span>
            <span className="visually-hidden">
              {t("flight.routeLabel", { flight: flight.flightNumber, city })}
            </span>
          </h1>
          <div className="pass__cities">
            <span>{cityName(flight.origin, language)}</span>
            <span>
              {city}, {countryName(flight.destination.country, language)}
            </span>
          </div>
          <dl className="pass__times">
            <div>
              <dt>{t("flight.departure")}</dt>
              <dd>
                {flight.delayMin > 0 && <s className="muted">{formatTime(flight.scheduledDeparture, language)}</s>}{" "}
                <strong>{formatTime(flight.estimatedDeparture, language)}</strong>
              </dd>
            </div>
            <div>
              <dt>{t("flight.duration")}</dt>
              <dd>{formatDuration(flight.durationMin, t)}</dd>
            </div>
            <div>
              <dt>{t("flight.arrival")}</dt>
              <dd>
                <strong>{formatTime(flight.estimatedArrival, language)}</strong> <small className="muted">{t("flight.almatyTime")}</small>
              </dd>
            </div>
          </dl>
          <p className="pass__date">{formatFullDate(flight.scheduledDeparture, language)}</p>
        </div>
        <div className="pass__stub">
          <span className="pass__stub-label">{t("flight.flight")}</span>
          <span className="pass__stub-value">{flight.flightNumber}</span>
          <span className="pass__stub-label">{t("flight.gate")}</span>
          <span className="pass__stub-value">{flight.gate}</span>
          <span className="pass__stub-label">{t("flight.terminal")}</span>
          <span className="pass__stub-value pass__stub-value--text">{t(`terminals.${flight.terminal}`)}</span>
        </div>
      </header>

      <div className="details__actions">
        {canBook ? (
          <Link to={`/flights/${flight.id}/book`} className="btn btn--sign btn--large">
            <Icon name="seat" size={20} /> {t("flight.bookSeat")}
          </Link>
        ) : (
          <span className="btn btn--large is-disabled" aria-disabled="true">
            {t(`booking.state.${bookingState(flight, now)}`)}
          </span>
        )}
        <FavoriteButton flight={flight} withLabel />
        <ShareFlight flight={flight} />
        <CalendarButtons event={flightEvent(flight, city)} />
      </div>

      <FlightTimeline flight={flight} now={now} />

      <div className="details__grid">
        <section className="panel" aria-labelledby="facts-title">
          <h2 id="facts-title" className="panel__title">
            {t("flight.facts")}
          </h2>
          <dl className="facts">
            <div>
              <dt>{t("flight.checkInDesks")}</dt>
              <dd>{flight.checkInDesks}</dd>
            </div>
            <div>
              <dt>{t("flight.aircraft")}</dt>
              <dd>{flight.aircraft.name}</dd>
            </div>
            <div>
              <dt>{t("flight.seatsAvailable")}</dt>
              <dd>
                {flight.seatsAvailable} / {flight.totalSeats}
              </dd>
            </div>
            <div>
              <dt>{t("flight.distance")}</dt>
              <dd>{t("units.km", { km: new Intl.NumberFormat(language).format(flight.distanceKm) })}</dd>
            </div>
            <div>
              <dt>{t("flight.baggage")}</dt>
              <dd>
                {t("flight.cabinBag", { kg: flight.baggage.cabinKg })}
                <br />
                {flight.baggage.checkedKg ? t("flight.checkedBag", { kg: flight.baggage.checkedKg }) : t("flight.noCheckedBag")}
              </dd>
            </div>
            <div>
              <dt>{t("flight.onTime")}</dt>
              <dd>
                <span className="meter" style={{ "--value": `${flight.onTimeRate}%` }} aria-hidden="true" /> {flight.onTimeRate}%
              </dd>
            </div>
            <div>
              <dt>{t("flight.co2")}</dt>
              <dd>{t("units.kg", { kg: flight.co2Kg })}</dd>
            </div>
            <div>
              <dt>{t("flight.date")}</dt>
              <dd>{flight.date}</dd>
            </div>
          </dl>
        </section>

        <section className="panel fares" aria-labelledby="fares-title">
          <h2 id="fares-title" className="panel__title">
            {t("flight.fares")}
          </h2>
          <div className="fare">
            <span className="fare__cabin">{t("cabin.economy")}</span>
            <Price amount={flight.prices.economy} className="fare__price" showOriginal />
            <span className="muted">{t("flight.economyNote")}</span>
          </div>
          <div className="fare fare--business">
            <span className="fare__cabin">{t("cabin.business")}</span>
            <Price amount={flight.prices.business} className="fare__price" showOriginal />
            <span className="muted">{t("flight.businessNote")}</span>
          </div>
          <p className="source">
            <Link to="/settings">{t("price.changeCurrency")}</Link>
          </p>
        </section>

        <WeatherCard place={flight.destination} highlightDate={flight.estimatedArrival.slice(0, 10)} />
      </div>
    </article>
  );
}
