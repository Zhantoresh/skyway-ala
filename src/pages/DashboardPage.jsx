import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router";
import BarList from "../components/ui/BarList.jsx";
import Price from "../components/ui/Price.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import StateMessage from "../components/ui/StateMessage.jsx";
import { errorText } from "../components/ui/errorText.js";
import { cityName, formatDateTime, formatIsoDate, formatMoney, formatNumber } from "../i18n/format.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useFetch } from "../hooks/useFetch.js";
import { useNow } from "../hooks/useNow.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { getAirportStats } from "../services/api/flightsApi.js";
import { getFlightsByIds } from "../services/api/flightsApi.js";
import { AIRLINES, DESTINATIONS, REGIONS } from "../services/api/data/places.js";
import { selectActiveBookings } from "../store/bookingsSlice.js";
import { selectTrips } from "../store/tripsSlice.js";

const TIME_GROUPS = [
  { key: "night", hours: [0, 6] },
  { key: "morning", hours: [6, 12] },
  { key: "day", hours: [12, 18] },
  { key: "evening", hours: [18, 24] },
];

export default function DashboardPage() {
  const { t } = useTranslation();
  useDocumentTitle(t("nav.dashboard"));
  return (
    <div className="dashboard">
      <header className="page-head">
        <div>
          <h1>{t("dashboard.title")}</h1>
          <p className="page-head__sub">{t("dashboard.subtitle")}</p>
        </div>
      </header>
      <PersonalSection />
      <AirportSection />
    </div>
  );
}

// ---------- the passenger's own data (bookings & trips from Firestore) ----------
function PersonalSection() {
  const { t, language } = useTranslation();
  const bookings = useSelector(selectActiveBookings);
  const trips = useSelector(selectTrips);
  const [filter, setFilter] = useState(null); // { by: "region" | "cabin" | "airline", key }
  const now = useNow(60_000);

    
  const flightIds = [...new Set(bookings.map((booking) => booking.flightId))].sort();
  const { data: flights } = useFetch(flightIds.length ? `flights-by-id:${flightIds.join(",")}` : null, (signal) => getFlightsByIds(flightIds, { signal }), {
    ttl: 5 * 60_000,
  });
  const enriched = useMemo(
    () =>
      bookings.map((booking) => {
        const flight = flights?.find((item) => item.id === booking.flightId);
        return {
          ...booking,
          region: DESTINATIONS[booking.destination]?.region ?? "domestic",
          airline: booking.flightNumber.slice(0, 2),
          distanceKm: flight?.distanceKm ?? 0,
          co2Kg: flight?.co2Kg ?? 0,
        };
      }),
    [bookings, flights],
  );

  const stats = useMemo(() => {
    const upcoming = enriched.filter((b) => new Date(b.departure).getTime() > now);
    const count = (key) =>
      enriched.reduce((acc, b) => {
        acc[b[key]] = (acc[b[key]] ?? 0) + 1;
        return acc;
      }, {});
    const spentBy = (key) =>
      enriched.reduce((acc, b) => {
        acc[b[key]] = (acc[b[key]] ?? 0) + b.price;
        return acc;
      }, {});
    const budget = trips.reduce((sum, trip) => sum + (trip.budget ?? 0), 0);
    return {
      total: enriched.length,
      upcoming: upcoming.length,
      spent: enriched.reduce((sum, b) => sum + b.price, 0),
      km: enriched.reduce((sum, b) => sum + b.distanceKm, 0),
      co2: enriched.reduce((sum, b) => sum + b.co2Kg, 0),
      average: enriched.length ? Math.round(enriched.reduce((sum, b) => sum + b.price, 0) / enriched.length) : 0,
      checkedIn: enriched.filter((b) => b.checkedIn).length,
      trips: trips.length,
      budgetUsed: budget ? Math.round((trips.reduce((sum, trip) => sum + (trip.spent ?? 0), 0) / budget) * 100) : null,
      byRegion: count("region"),
      byCabin: spentBy("cabin"),
      byAirline: count("airline"),
    };
  }, [enriched, trips, now]);

  const toggle = (by) => (key) => setFilter((current) => (current?.by === by && current.key === key ? null : { by, key }));
  const visible = filter ? enriched.filter((b) => b[filter.by] === filter.key) : enriched;

  if (!enriched.length && !trips.length) {
    return (
      <section className="dash-section">
        <h2 className="section-title">{t("dashboard.personal")}</h2>
        <StateMessage
          kind="empty"
          icon="dashboard"
          title={t("dashboard.emptyTitle")}
          text={t("dashboard.emptyText")}
          action={
            <Link to="/flights" className="btn btn--primary">
              {t("home.signs.departures")}
            </Link>
          }
        />
      </section>
    );
  }

  return (
    <section className="dash-section" aria-labelledby="personal-title">
      <h2 id="personal-title" className="section-title">
        {t("dashboard.personal")}
      </h2>
      <ul className="tiles">
        <li className="tile tile--sign">
          <span className="tile__value">{stats.upcoming}</span>
          <span className="tile__label">{t("dashboard.upcoming")}</span>
        </li>
        <li className="tile">
          <span className="tile__value">
            <Price amount={stats.spent} />
          </span>
          <span className="tile__label">{t("dashboard.spent", { count: stats.total })}</span>
        </li>
        <li className="tile">
          <span className="tile__value">{t("units.km", { km: formatNumber(stats.km, language) })}</span>
          <span className="tile__label">{t("dashboard.distance")}</span>
        </li>
        <li className="tile">
          <span className="tile__value">
            <Price amount={stats.average} />
          </span>
          <span className="tile__label">{t("dashboard.average")}</span>
        </li>
        <li className="tile">
          <span className="tile__value">{t("units.kg", { kg: formatNumber(stats.co2, language) })}</span>
          <span className="tile__label">{t("dashboard.co2")}</span>
        </li>
        <li className="tile">
          <span className="tile__value">{stats.budgetUsed == null ? stats.trips : `${stats.budgetUsed}%`}</span>
          <span className="tile__label">{stats.budgetUsed == null ? t("dashboard.trips") : t("dashboard.budgetUsed", { count: stats.trips })}</span>
        </li>
      </ul>

      {enriched.length > 0 && (
        <>
          <div className="dash-grid">
            <div className="panel">
              <h3 className="panel__title">{t("dashboard.byRegion")}</h3>
              <BarList
                label={t("dashboard.byRegion")}
                items={REGIONS.filter((r) => stats.byRegion[r]).map((r) => ({ key: r, label: t(`regions.${r}`), value: stats.byRegion[r] }))}
                selected={filter?.by === "region" ? filter.key : null}
                onSelect={toggle("region")}
              />
            </div>
            <div className="panel">
              <h3 className="panel__title">{t("dashboard.byCabin")}</h3>
              <BarList
                label={t("dashboard.byCabin")}
                items={["economy", "business"].filter((c) => stats.byCabin[c]).map((c) => ({ key: c, label: t(`cabin.${c}`), value: stats.byCabin[c] }))}
                format={(v) => formatMoney(v, language)}
                selected={filter?.by === "cabin" ? filter.key : null}
                onSelect={toggle("cabin")}
              />
            </div>
            <div className="panel">
              <h3 className="panel__title">{t("dashboard.byAirline")}</h3>
              <BarList
                label={t("dashboard.byAirline")}
                items={Object.entries(stats.byAirline)
                  .sort((a, b) => b[1] - a[1])
                  .map(([code, value]) => ({ key: code, label: AIRLINES[code]?.name ?? code, value }))}
                selected={filter?.by === "airline" ? filter.key : null}
                onSelect={toggle("airline")}
              />
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3 className="panel__title">
                {filter ? t("dashboard.filtered", { value: filterLabel(filter, t) }) : t("dashboard.allBookings")}
              </h3>
              {filter && (
                <button type="button" className="link-button" onClick={() => setFilter(null)}>
                  {t("filters.reset")}
                </button>
              )}
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{t("flight.flight")}</th>
                  <th scope="col">{t("board.destination")}</th>
                  <th scope="col">{t("flight.departure")}</th>
                  <th scope="col">{t("booking.seat")}</th>
                  <th scope="col" className="num">
                    {t("booking.total")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <Link to={`/profile/bookings/${b.id}`}>{b.flightNumber}</Link>
                    </td>
                    <td>{cityName({ iata: b.destination, ...DESTINATIONS[b.destination] }, language)}</td>
                    <td>{formatDateTime(b.departure, language)}</td>
                    <td>{b.seat}</td>
                    <td className="num">
                      <Price amount={b.price} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function filterLabel(filter, t) {
  if (filter.by === "region") return t(`regions.${filter.key}`);
  if (filter.by === "cabin") return t(`cabin.${filter.key}`);
  return AIRLINES[filter.key]?.name ?? filter.key;
}

// ---------- the airport today (aggregated by the Flights API) ----------
function AirportSection() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const [date, setDate] = useState("");
  const { data, error, loading, refetch } = useFetch(`stats:${date || "today"}`, (signal) => getAirportStats(date, { signal }), { ttl: 60_000 });

  return (
    <section className="dash-section" aria-labelledby="airport-title">
      <div className="panel__head">
        <h2 id="airport-title" className="section-title">
          {t("dashboard.airport")}
        </h2>
        {data && (
          <select className="input input--small" value={date || data.date} onChange={(e) => setDate(e.target.value)} aria-label={t("filters.date")}>
            {data.dates.map((d) => (
              <option key={d} value={d}>
                {formatIsoDate(d, language, true)}
              </option>
            ))}
          </select>
        )}
      </div>
      {loading ? (
        <Skeleton rows={2} height={90} />
      ) : error && !data ? (
        <StateMessage kind="error" text={errorText(error, t)} action={<button type="button" className="btn btn--primary" onClick={refetch}>{t("common.retry")}</button>} />
      ) : (
        <>
          <ul className="tiles">
            <li className="tile">
              <span className="tile__value">{data.total}</span>
              <span className="tile__label">{t("dashboard.flightsDay")}</span>
            </li>
            <li className="tile">
              <span className="tile__value">{data.total ? Math.round(((data.total - data.delayed - data.cancelled) / data.total) * 100) : 0}%</span>
              <span className="tile__label">{t("dashboard.onTime")}</span>
            </li>
            <li className="tile tile--wait">
              <Link to={`/flights?date=${data.date}&status=delayed&past=1`} className="tile__link">
                <span className="tile__value">{data.delayed}</span>
                <span className="tile__label">{t("dashboard.delayed", { min: data.averageDelayMin })}</span>
              </Link>
            </li>
            <li className="tile tile--stop">
              <Link to={`/flights?date=${data.date}&status=cancelled`} className="tile__link">
                <span className="tile__value">{data.cancelled}</span>
                <span className="tile__label">{t("dashboard.cancelled")}</span>
              </Link>
            </li>
            <li className="tile">
              <span className="tile__value">{formatNumber(data.seatsAvailable, language)}</span>
              <span className="tile__label">{t("dashboard.freeSeats")}</span>
            </li>
          </ul>
          <div className="dash-grid">
            <div className="panel">
              <h3 className="panel__title">{t("dashboard.byRegionDay")}</h3>
              <BarList
                label={t("dashboard.byRegionDay")}
                items={REGIONS.map((r) => ({ key: r, label: t(`regions.${r}`), value: data.byRegion[r] ?? 0 }))}
                onSelect={(region) => navigate(`/flights?date=${data.date}&region=${region}`)}
              />
              <p className="source">{t("dashboard.clickHint")}</p>
            </div>
            <div className="panel">
              <h3 className="panel__title">{t("dashboard.byTime")}</h3>
              <BarList
                label={t("dashboard.byTime")}
                items={TIME_GROUPS.map((g) => ({
                  key: g.key,
                  label: `${t(`times.${g.key}`)} (${g.hours[0]}–${g.hours[1]})`,
                  value: data.byHour.slice(g.hours[0], g.hours[1]).reduce((a, b) => a + b, 0),
                }))}
                onSelect={(time) => navigate(`/flights?date=${data.date}&time=${time}`)}
              />
            </div>
            <div className="panel">
              <h3 className="panel__title">{t("dashboard.byAirlineDay")}</h3>
              <BarList
                label={t("dashboard.byAirlineDay")}
                items={Object.entries(data.byAirline)
                  .sort((a, b) => b[1] - a[1])
                  .map(([code, value]) => ({ key: code, label: AIRLINES[code].name, value }))}
                onSelect={(airline) => navigate(`/flights?date=${data.date}&airline=${airline}`)}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
