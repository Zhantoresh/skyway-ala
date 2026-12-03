import { Link } from "react-router";
import { cityName, formatTime } from "../../i18n/format.js";
import { useNow } from "../../hooks/useNow.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { upcomingDepartures } from "../../services/api/flightsApi.js";
import FlapText from "./FlapText.jsx";

const TONE = { boarding: "go", final: "stop", delayed: "wait", cancelled: "stop", checkin: "info" };

// The Home page hero: the next departures from ALA on a split-flap board. Every 30 s the clock
// ticks, statuses change (check-in → boarding → final call…) and the changed letters flip.
export default function DeparturesBoard({ rows = 8 }) {
  const { t, language } = useTranslation();
  const now = useNow(30_000);
  const flights = upcomingDepartures(rows, now);

  return (
    <section className="board" aria-labelledby="board-title">
      <header className="board__head">
        <h2 id="board-title" className="board__title">
          <span>{t("board.title")}</span>
          <span className="board__title-alt">{t("board.titleAlt")}</span>
        </h2>
        <span className="board__clock">
          <FlapText text={formatTime(now, language)} length={5} />
        </span>
      </header>
      <div className="board__table" role="table" aria-label={t("board.title")}>
        <div className="board__row board__row--head" role="row">
          <span role="columnheader">{t("board.time")}</span>
          <span role="columnheader" className="board__flight">{t("board.flight")}</span>
          <span role="columnheader">{t("board.destination")}</span>
          <span role="columnheader" className="board__gate">{t("board.gate")}</span>
          <span role="columnheader">{t("board.remarks")}</span>
        </div>
        {flights.map((flight, i) => (
          <Link key={flight.id} to={`/flights/${flight.id}`} className={`board__row board__row--${TONE[flight.status] ?? "plain"}`} role="row">
            <span role="cell">
              <FlapText text={formatTime(flight.scheduledDeparture, language)} length={5} delay={i * 90} />
            </span>
            <span role="cell" className="board__flight">
              <FlapText text={flight.flightNumber.replace(" ", "")} length={6} delay={i * 90 + 60} />
            </span>
            <span role="cell" className="board__dest">
              <FlapText text={cityName(flight.destination, language)} length={10} delay={i * 90 + 120} />
            </span>
            <span role="cell" className="board__gate">
              <FlapText text={flight.gate} length={3} delay={i * 90 + 180} />
            </span>
            <span role="cell" className="board__remark">
              <FlapText
                text={flight.status === "delayed" ? `${t("board.remark.delayed")} ${formatTime(flight.estimatedDeparture, language)}` : t(`board.remark.${flight.status}`)}
                length={11}
                delay={i * 90 + 220}
              />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
