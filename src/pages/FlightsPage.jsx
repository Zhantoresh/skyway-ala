import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useSearchParams } from "react-router";
import FiltersPanel from "../components/flights/FiltersPanel.jsx";
import FlightRow from "../components/flights/FlightRow.jsx";
import Icon from "../components/ui/Icon.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import StateMessage from "../components/ui/StateMessage.jsx";
import { errorText } from "../components/ui/errorText.js";
import { formatDateTime } from "../i18n/format.js";
import { useDebounce } from "../hooks/useDebounce.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useFlights } from "../hooks/useFlights.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { PAGE_SIZES, SORT_FIELDS } from "../services/api/flightsApi.js";
import { windowDates } from "../services/api/data/schedule.js";
import { lastSearchSaved } from "../store/settingsSlice.js";

const FILTER_KEYS = ["date", "region", "time", "terminal", "status", "airline", "maxPrice", "minSeats", "past"];

export default function FlightsPage() {
  const { t, language } = useTranslation();
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, error, loading, refreshing, fromCache, savedAt, refetch, params } = useFlights(searchParams);
  const [filtersOpen, setFiltersOpen] = useState(false);
  useDocumentTitle(t("flights.title"));

  // ---- search box: typing is local, the URL (and the request) changes after a pause ----
  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery);
  if (urlQuery !== seenUrlQuery) {
    setSeenUrlQuery(urlQuery);
    // changed from outside (Back/Forward, a link, "reset") → show it in the box.
    // When the box itself wrote the URL, both are already equal and the text stays as typed.
    if (urlQuery !== query.trim()) setQuery(urlQuery);
  }
  const debouncedQuery = useDebounce(query, 400);
  const lastDebounced = useRef(debouncedQuery);
  useEffect(() => {
    // react only to a NEW pause in typing; a URL changed by Back/Forward or a link must not be
    // overwritten by the old text of the box
    if (debouncedQuery === lastDebounced.current) return;
    lastDebounced.current = debouncedQuery;
    const value = debouncedQuery.trim();
    if (value === (searchParams.get("q") ?? "")) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set("q", value);
        else next.delete("q");
        next.delete("page");
        return next;
      },
      { replace: true }, // typing does not add one history entry per letter
    );
    if (value) dispatch(lastSearchSaved(value));
  }, [debouncedQuery, searchParams, setSearchParams, dispatch]);

  // ---- filters / sort / page → URL ----
  function update(changes, resetPage = true) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of Object.entries(changes)) {
        if (value === "" || value == null || (Array.isArray(value) && !value.length)) next.delete(key);
        else next.set(key, Array.isArray(value) ? value.join(",") : String(value));
      }
      if (resetPage) next.delete("page");
      return next;
    });
  }
  const setParam = (key, value) => update({ [key]: value });
  const toggleInList = (key, value) => update({ [key]: params[key].includes(value) ? params[key].filter((v) => v !== value) : [...params[key], value] });
  const reset = () =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      FILTER_KEYS.forEach((key) => next.delete(key));
      next.delete("page");
      return next;
    });
  const activeCount = FILTER_KEYS.filter((key) => searchParams.get(key)).length;
  const dates = data?.dates ?? windowDates();

  return (
    <div className="flights-page">
      <header className="page-head">
        <div>
          <h1>{t("flights.title")}</h1>
          <p className="page-head__sub">{t("flights.subtitle")}</p>
        </div>
      </header>

      <div className="flights-layout">
        <div className={`flights-layout__filters ${filtersOpen ? "is-open" : ""}`}>
          <FiltersPanel
            params={params}
            dates={dates}
            setParam={setParam}
            toggleInList={toggleInList}
            reset={reset}
            activeCount={activeCount}
            onClose={filtersOpen ? () => setFiltersOpen(false) : null}
          />
        </div>
        {filtersOpen && <button type="button" className="scrim" aria-label={t("common.close")} onClick={() => setFiltersOpen(false)} />}

        <section className="flights-layout__results" aria-labelledby="results-title">
          <div className="toolbar">
            <label className="toolbar__search">
              <Icon name="search" size={18} />
              <span className="visually-hidden">{t("search.label")}</span>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("flights.searchPlaceholder")} />
            </label>
            <button type="button" className="btn btn--ghost toolbar__filters" onClick={() => setFiltersOpen(true)}>
              <Icon name="filter" size={18} /> {t("filters.title")}
              {activeCount > 0 && <span className="count-pill">{activeCount}</span>}
            </button>
            <div className="toolbar__sort">
              <label>
                <span className="visually-hidden">{t("sort.label")}</span>
                <select className="input" value={params.sort} onChange={(e) => update({ sort: e.target.value === "departure" ? "" : e.target.value })}>
                  {SORT_FIELDS.map((field) => (
                    <option key={field} value={field}>
                      {t(`sort.${field}`)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="btn btn--ghost btn--icon"
                onClick={() => update({ order: params.order === "asc" ? "desc" : "" })}
                aria-label={params.order === "asc" ? t("sort.asc") : t("sort.desc")}
                title={params.order === "asc" ? t("sort.asc") : t("sort.desc")}
              >
                <span className={`order-arrow ${params.order === "desc" ? "is-desc" : ""}`} aria-hidden="true">
                  ↑
                </span>
              </button>
              <label>
                <span className="visually-hidden">{t("list.pageSize")}</span>
                <select className="input" value={params.pageSize} onChange={(e) => update({ pageSize: e.target.value === "10" ? "" : e.target.value })}>
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {t("list.perPage", { count: size })}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <h2 id="results-title" className="results-count" aria-live="polite">
            {data ? t("flights.found", { count: data.total }) : t("state.loading")}
            {refreshing && <span className="spinner spinner--small" aria-label={t("state.loading")} />}
          </h2>
          {fromCache && (
            <p className="cache-note">
              <Icon name="offline" size={16} /> {t("cache.savedCopy", { time: formatDateTime(savedAt, language) })}
              <button type="button" className="link-button" onClick={refetch}>
                {t("common.retry")}
              </button>
            </p>
          )}

          {loading ? (
            <Skeleton rows={params.pageSize > 10 ? 8 : 6} />
          ) : error && !data ? (
            <StateMessage kind={error.name === "NetworkError" ? "offline" : "error"} text={errorText(error, t)} action={<button type="button" className="btn btn--primary" onClick={refetch}>{t("common.retry")}</button>} />
          ) : data.items.length === 0 ? (
            <StateMessage
              kind="empty"
              title={t("flights.emptyTitle")}
              text={t("flights.emptyText")}
              action={
                <button type="button" className="btn btn--ghost" onClick={() => { setQuery(""); setSearchParams({}); }}>
                  {t("filters.resetAll")}
                </button>
              }
            />
          ) : (
            <>
              <div className="frow-head" aria-hidden="true">
                <span>{t("board.time")}</span>
                <span>{t("board.destination")}</span>
                <span>{t("board.flight")}</span>
                <span>{t("board.gate")}</span>
                <span>{t("board.remarks")}</span>
                <span>{t("flight.price")}</span>
              </div>
              <ul className={`frows ${refreshing ? "is-refreshing" : ""}`}>
                {data.items.map((flight) => (
                  <FlightRow key={flight.id} flight={flight} />
                ))}
              </ul>
              <Pagination page={data.page} totalPages={data.totalPages} onChange={(page) => update({ page: page === 1 ? "" : page }, false)} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}