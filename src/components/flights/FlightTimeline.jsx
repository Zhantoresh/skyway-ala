import { formatTime } from "../../i18n/format.js";
import { useTranslation } from "../../hooks/useTranslation.js";

// The life of a flight as four stops on a line; the stops already passed are filled.
const STEPS = [
  { key: "checkin", offsetMin: -180 },
  { key: "boarding", offsetMin: -40 },
  { key: "departed", offsetMin: 0 },
  { key: "landed", offsetMin: null },
];
const ORDER = { scheduled: 0, delayed: 0, checkin: 1, boarding: 2, final: 2, departed: 3, landed: 4, cancelled: -1 };

export default function FlightTimeline({ flight, now }) {
  const { t, language } = useTranslation();
  const reached = ORDER[flight.status] ?? 0;
  const departure = new Date(flight.estimatedDeparture).getTime();
  const progress =
    flight.status === "departed" ? Math.min(1, Math.max(0, (now - departure) / (flight.durationMin * 60_000))) : flight.status === "landed" ? 1 : 0;

  if (flight.status === "cancelled") return <p className="timeline timeline--cancelled">{t("flight.cancelledNote")}</p>;

  return (
    <div className="timeline">
      <ol className="timeline__steps">
        {STEPS.map((step, i) => {
          const time = step.offsetMin == null ? flight.estimatedArrival : new Date(departure + step.offsetMin * 60_000).toISOString();
          return (
            <li key={step.key} className={i < reached ? "is-done" : i === reached ? "is-next" : ""}>
              <span className="timeline__dot" aria-hidden="true" />
              <span className="timeline__name">{t(`timeline.${step.key}`)}</span>
              <time className="timeline__time">{formatTime(time, language)}</time>
            </li>
          );
        })}
      </ol>
      {flight.status === "departed" && (
        <div className="timeline__air" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={t("timeline.inAir")}>
          <span style={{ width: `${progress * 100}%` }} />
          <small>{t("timeline.inAirLeft", { min: Math.max(0, Math.round(flight.durationMin * (1 - progress))) })}</small>
        </div>
      )}
    </div>
  );
}
