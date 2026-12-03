import { useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router";
import Alatau from "../components/board/Alatau.jsx";
import DeparturesBoard from "../components/board/DeparturesBoard.jsx";
import Icon from "../components/ui/Icon.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useNow } from "../hooks/useNow.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { addDays, almatyDate } from "../services/api/data/schedule.js";
import { REGIONS } from "../services/api/flightsApi.js";
import { formatIsoDate } from "../i18n/format.js";
import { selectActiveBookings } from "../store/bookingsSlice.js";
import NextFlight from "../components/flights/NextFlight.jsx";

export default function HomePage() {
  const { t, language } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const now = useNow(60_000);
  const bookings = useSelector(selectActiveBookings);
  const [q, setQ] = useState("");
  useDocumentTitle(null);

  const today = almatyDate(now);
  const days = [0, 1, 2, 3, 4, 5, 6].map((offset) => addDays(today, offset));
  const nextBooking = bookings.find((b) => new Date(b.departure).getTime() > now - 3600_000);

  function submit(event) {
    event.preventDefault();
    navigate(`/flights${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  }

  return (
    <div className="home">
      <section className="hero">
        <div className="hero__sky" aria-hidden="true" />
        <Alatau />
        <div className="hero__inner">
          <div className="hero__copy">
            <p className="hero__airport">{t("home.airport")}</p>
            <h1 className="hero__title">{t("home.title")}</h1>
            <form className="hero__search" onSubmit={submit} role="search">
              <Icon name="search" />
              <input value={q} onChange={(event) => setQ(event.target.value)} placeholder={t("home.searchPlaceholder")} aria-label={t("search.label")} />
              <button type="submit" className="btn btn--sign">
                {t("home.find")}
              </button>
            </form>
            <ul className="hero__days" aria-label={t("home.days")}>
              {days.map((date, i) => (
                <li key={date}>
                  <Link to={`/flights?date=${date}`} className="chip">
                    {i === 0 ? t("common.today") : i === 1 ? t("common.tomorrow") : formatIsoDate(date, language)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <DeparturesBoard rows={8} />
        </div>
      </section>

      {user && nextBooking && <NextFlight booking={nextBooking} />}

      <section className="signs" aria-label={t("home.wayfinding")}>
        <Link to="/flights" className="sign sign--yellow">
          <Icon name="departures" size={34} />
          <span className="sign__text">
            <strong>{t("home.signs.departures")}</strong>
            <span>{t("home.signs.departuresText")}</span>
          </span>
          <Icon name="arrow" className="sign__arrow" />
        </Link>
        <Link to="/trips" className="sign sign--dark">
          <Icon name="users" size={34} />
          <span className="sign__text">
            <strong>{t("home.signs.trips")}</strong>
            <span>{t("home.signs.tripsText")}</span>
          </span>
          <Icon name="arrow" className="sign__arrow" />
        </Link>
        <Link to="/radar" className="sign sign--dark">
          <Icon name="radar" size={34} />
          <span className="sign__text">
            <strong>{t("home.signs.radar")}</strong>
            <span>{t("home.signs.radarText")}</span>
          </span>
          <Icon name="arrow" className="sign__arrow" />
        </Link>
      </section>

      <section className="regions">
        <h2 className="section-title">{t("home.whereTo")}</h2>
        <div className="regions__list">
          {REGIONS.map((region) => (
            <Link key={region} to={`/flights?region=${region}`} className={`region region--${region}`}>
              <span className="region__name">{t(`regions.${region}`)}</span>
              <span className="region__cities">{t(`home.regionCities.${region}`)}</span>
            </Link>
          ))}
        </div>
      </section>

      {!user && (
        <section className="home-cta">
          <div>
            <h2>{t("home.ctaTitle")}</h2>
            <p>{t("home.ctaText")}</p>
          </div>
          <div className="home-cta__actions">
            <Link to="/signup" className="btn btn--primary">
              {t("nav.signup")}
            </Link>
            <Link to="/login" className="btn btn--ghost">
              {t("nav.login")}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
