import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import FlightTimeline from "../components/flights/FlightTimeline.jsx";
import StatusBadge from "../components/flights/StatusBadge.jsx";
import StateMessage from "../components/ui/StateMessage.jsx";
import { errorText } from "../components/ui/errorText.js";
import { cityName, formatFullDate, formatTime } from "../i18n/format.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useFlight } from "../hooks/useFlights.js";
import { useNow } from "../hooks/useNow.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { statusAt } from "../services/api/data/schedule.js";
import { firebaseEnabled } from "../services/firebase/app.js";
import { subscribeShare } from "../services/firebase/shares.js";

// /follow/:token — public page for family & friends: no account needed, updates by itself.
export default function FollowPage() {
  const { token } = useParams();
  const { t, language } = useTranslation();
  const now = useNow(30_000);
  const [share, setShare] = useState(undefined); // undefined = loading, null = not found
  const [error, setError] = useState(null);
  useDocumentTitle(t("follow.title"));

  useEffect(() => {
    if (!firebaseEnabled) return undefined;
    return subscribeShare(token, setShare, setError);
  }, [token]);

  const { data: flight, error: flightError } = useFlight(share?.flightId ?? null);

  if (!firebaseEnabled) return <StateMessage kind="error" text={t("auth.errors.notConfigured")} />;
  if (error) return <StateMessage kind="error" text={errorText(error, t)} />;
  if (share === undefined) return <StateMessage kind="loading" />;
  if (share === null) return <StateMessage kind="notFound" title={t("follow.notFound")} text={t("follow.notFoundText")} action={<Link to="/" className="btn btn--primary">SkyWay ALA</Link>} />;
  if (flightError) return <StateMessage kind="error" text={errorText(flightError, t)} />;
  if (!flight) return <StateMessage kind="loading" />;

  const live = { ...flight, status: statusAt(flight, now) };
  const city = cityName(live.destination, language);
  return (
    <article className="follow">
      <p className="follow__who">{t("follow.intro", { name: share.ownerName })}</p>
      <h1 className="follow__route">
        ALA → {live.destination.iata} <span>{city}</span>
      </h1>
      {share.message && <blockquote className="follow__message">“{share.message}”</blockquote>}
      <div className="follow__status">
        <StatusBadge status={live.status} delayMin={live.delayMin} />
        <span>
          {live.flightNumber}, {formatFullDate(live.scheduledDeparture, language)}
        </span>
      </div>
      <dl className="pass__times">
        <div>
          <dt>{t("flight.departure")}</dt>
          <dd>
            <strong>{formatTime(live.estimatedDeparture, language)}</strong>
          </dd>
        </div>
        <div>
          <dt>{t("flight.arrival")}</dt>
          <dd>
            <strong>{formatTime(live.estimatedArrival, language)}</strong> <small className="muted">{t("flight.almatyTime")}</small>
          </dd>
        </div>
        <div>
          <dt>{t("flight.gate")}</dt>
          <dd>{live.gate}</dd>
        </div>
        {share.seat && (
          <div>
            <dt>{t("booking.seat")}</dt>
            <dd>{share.seat}</dd>
          </div>
        )}
      </dl>
      <FlightTimeline flight={live} now={now} />
      <p className="muted small">{t("follow.live")}</p>
    </article>
  );
}
