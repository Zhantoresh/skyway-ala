import { formatIsoDate } from "../../i18n/format.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { AIRLINES } from "../../services/api/data/places.js";
import { REGIONS, STATUSES, TERMINALS, TIMES_OF_DAY } from "../../services/api/flightsApi.js";
import Icon from "../ui/Icon.jsx";

const PRICE_STEPS = [30000, 50000, 80000, 120000, 200000];
const SEAT_STEPS = [1, 2, 4, 10];

// Filters only change the URL (?region=…&status=…); the list reads the URL and asks the API.
export default function FiltersPanel({ params, dates, setParam, toggleInList, reset, activeCount, onClose }) {
  const { t, language } = useTranslation();
  return (
    <aside className="filters" aria-label={t("filters.title")}>
      <header className="filters__head">
        <h2>
          <Icon name="filter" size={18} /> {t("filters.title")}
        </h2>
        {activeCount > 0 && (
          <button type="button" className="link-button" onClick={reset}>
            {t("filters.reset")}
          </button>
        )}
        {onClose && (
          <button type="button" className="btn btn--ghost btn--icon filters__close" onClick={onClose} aria-label={t("common.close")}>
            <Icon name="close" />
          </button>
        )}
      </header>

      <div className="filters__group">
        <label className="filters__label" htmlFor="f-date">
          {t("filters.date")}
        </label>
        <select id="f-date" className="input" value={params.date} onChange={(e) => setParam("date", e.target.value)}>
          <option value="">{t("filters.anyDate")}</option>
          {dates.map((date) => (
            <option key={date} value={date}>
              {formatIsoDate(date, language, true)}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="filters__group">
        <legend className="filters__label">{t("filters.region")}</legend>
        {REGIONS.map((region) => (
          <label key={region} className="check">
            <input type="checkbox" checked={params.region.includes(region)} onChange={() => toggleInList("region", region)} />
            <span>{t(`regions.${region}`)}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="filters__group">
        <legend className="filters__label">{t("filters.time")}</legend>
        <div className="segmented">
          <button type="button" className={!params.time ? "is-on" : ""} onClick={() => setParam("time", "")}>
            {t("filters.any")}
          </button>
          {TIMES_OF_DAY.map((time) => (
            <button key={time} type="button" className={params.time === time ? "is-on" : ""} onClick={() => setParam("time", time)} title={t(`times.${time}Hint`)}>
              {t(`times.${time}`)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="filters__group">
        <legend className="filters__label">{t("filters.terminal")}</legend>
        <div className="segmented">
          <button type="button" className={!params.terminal ? "is-on" : ""} onClick={() => setParam("terminal", "")}>
            {t("filters.any")}
          </button>
          {TERMINALS.map((terminal) => (
            <button key={terminal} type="button" className={params.terminal === terminal ? "is-on" : ""} onClick={() => setParam("terminal", terminal)}>
              {t(`terminals.${terminal}`)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="filters__group">
        <legend className="filters__label">{t("filters.status")}</legend>
        <div className="chips">
          {STATUSES.map((status) => (
            <button key={status} type="button" className={`chip ${params.status.includes(status) ? "is-on" : ""}`} aria-pressed={params.status.includes(status)} onClick={() => toggleInList("status", status)}>
              {t(`status.${status}`)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="filters__group">
        <legend className="filters__label">{t("filters.airline")}</legend>
        {Object.values(AIRLINES).map((airline) => (
          <label key={airline.code} className="check">
            <input type="checkbox" checked={params.airline.includes(airline.code)} onChange={() => toggleInList("airline", airline.code)} />
            <span className="airline-dot" style={{ "--airline": airline.color }} aria-hidden="true" />
            <span>{airline.name}</span>
          </label>
        ))}
      </fieldset>

      <div className="filters__group filters__pair">
        <div>
          <label className="filters__label" htmlFor="f-price">
            {t("filters.maxPrice")}
          </label>
          <select id="f-price" className="input" value={params.maxPrice ?? ""} onChange={(e) => setParam("maxPrice", e.target.value)}>
            <option value="">{t("filters.any")}</option>
            {PRICE_STEPS.map((step) => (
              <option key={step} value={step}>
                ≤ {new Intl.NumberFormat(language).format(step)} ₸
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="filters__label" htmlFor="f-seats">
            {t("filters.minSeats")}
          </label>
          <select id="f-seats" className="input" value={params.minSeats ?? ""} onChange={(e) => setParam("minSeats", e.target.value)}>
            <option value="">{t("filters.any")}</option>
            {SEAT_STEPS.map((step) => (
              <option key={step} value={step}>
                {step}+
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="check filters__group">
        <input type="checkbox" checked={params.past} onChange={(e) => setParam("past", e.target.checked ? "1" : "")} />
        <span>{t("filters.past")}</span>
      </label>
    </aside>
  );
}
