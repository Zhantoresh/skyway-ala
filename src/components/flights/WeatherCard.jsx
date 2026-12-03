import { cityName, formatIsoDate } from "../../i18n/format.js";
import { useWeather } from "../../hooks/useLiveData.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { weatherKind } from "../../services/live/weather.js";

// Live weather at the destination (Open-Meteo), highlighting the day of arrival.
export default function WeatherCard({ place, highlightDate }) {
  const { t, language } = useTranslation();
  const { data, error, loading, fromCache } = useWeather(place);
  return (
    <section className="panel weather" aria-labelledby="weather-title">
      <h2 id="weather-title" className="panel__title">
        {t("weather.title", { city: cityName(place, language) })}
      </h2>
      {loading && <p className="muted">{t("state.loading")}</p>}
      {error && !data && <p className="muted">{t("weather.unavailable")}</p>}
      {data && (
        <>
          <p className="weather__now">
            <span className="weather__icon" aria-hidden="true">
              {weatherKind(data.current.code).icon}
            </span>
            <span className="weather__temp">{data.current.temperature}°</span>
            <span>
              {t(`weather.kinds.${weatherKind(data.current.code).key}`)}
              <br />
              <small className="muted">{t("weather.wind", { speed: data.current.windKmh })}</small>
            </span>
          </p>
          <ol className="weather__days">
            {data.daily.map((day) => (
              <li key={day.date} className={day.date === highlightDate ? "is-arrival" : ""}>
                <span>{formatIsoDate(day.date, language)}</span>
                <span aria-hidden="true">{weatherKind(day.code).icon}</span>
                <span>
                  {day.max}° <small>{day.min}°</small>
                </span>
              </li>
            ))}
          </ol>
          <p className="source">
            {t("weather.source")} {fromCache && t("cache.offlineCopy")}
          </p>
        </>
      )}
    </section>
  );
}
