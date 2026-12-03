import { Link } from "react-router";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useTranslation } from "../hooks/useTranslation.js";

export default function AboutPage() {
  const { t } = useTranslation();
  useDocumentTitle(t("nav.about"));
  const sources = [
    ["Open-Meteo", "https://open-meteo.com", "about.sources.weather"],
    ["currency-api (fawazahmed0)", "https://github.com/fawazahmed0/exchange-api", "about.sources.rates"],
    ["OpenSky Network", "https://opensky-network.org", "about.sources.opensky"],
    ["adsb.fi", "https://adsb.fi", "about.sources.adsb"],
    ["OpenStreetMap", "https://www.openstreetmap.org/copyright", "about.sources.osm"],
  ];
  return (
    <article className="about">
      <header className="page-head">
        <div>
          <h1>{t("about.title")}</h1>
          <p className="page-head__sub">{t("about.lead")}</p>
        </div>
      </header>
      <div className="about__grid">
        <section className="panel">
          <h2 className="panel__title">{t("about.whatTitle")}</h2>
          <ul className="plain-list">
            {["flights", "booking", "trips", "follow", "radar", "offline"].map((key) => (
              <li key={key}>{t(`about.what.${key}`)}</li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <h2 className="panel__title">{t("about.dataTitle")}</h2>
          <p>{t("about.data")}</p>
          <ul className="plain-list">
            {sources.map(([name, url, key]) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noreferrer">
                  {name}
                </a>{" "}
                <span className="muted">{t(key)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <h2 className="panel__title">{t("about.techTitle")}</h2>
          <p>{t("about.tech")}</p>
          <p className="muted small">{t("about.author")}</p>
        </section>
      </div>
      <p>
        <Link to="/flights" className="btn btn--sign">
          {t("home.signs.departures")}
        </Link>
      </p>
    </article>
  );
}
