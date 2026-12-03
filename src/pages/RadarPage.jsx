import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Link } from "react-router";
import Icon from "../components/ui/Icon.jsx";
import { formatTime } from "../i18n/format.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useLiveRadar } from "../hooks/useLiveData.js";
import { useOnlineStatus } from "../hooks/useOnlineStatus.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { RADAR_CENTER } from "../services/live/radar.js";

const planeIcon = (heading, selected, ground) =>
  L.divIcon({
    className: `plane-marker ${selected ? "is-selected" : ""} ${ground ? "is-ground" : ""}`,
    html: `<svg viewBox="0 0 24 24" width="26" height="26" style="transform:rotate(${heading}deg)"><path d="M12 2c.8 0 1.3.9 1.3 2v5.2l7.7 4.6v2l-7.7-2.3v4.6l2.4 1.8V21L12 20l-3.7 1v-1.1l2.4-1.8v-4.6L3 15.8v-2l7.7-4.6V4c0-1.1.5-2 1.3-2z"/></svg>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });

// Live aircraft over Almaty (OpenSky Network, fallback adsb.fi) on an OpenStreetMap map.
export default function RadarPage() {
  const { t, language } = useTranslation();
  const online = useOnlineStatus();
  const { aircraft, source, updatedAt, loading, simulated, liveEmpty } = useLiveRadar(30_000);
  const [selectedId, setSelectedId] = useState(null);
  const mapRef = useRef(null);
  const mapNode = useRef(null);
  const layerRef = useRef(null);
  useDocumentTitle(t("radar.title"));

  // create the map once
  useEffect(() => {
    const map = L.map(mapNode.current, { zoomControl: true, attributionControl: true }).setView([RADAR_CENTER.lat, RADAR_CENTER.lon], 8);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 13,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    L.circleMarker([RADAR_CENTER.lat, RADAR_CENTER.lon], { radius: 7, color: "#ffc72c", weight: 3, fillColor: "#16212b", fillOpacity: 1 })
      .bindTooltip("ALA")
      .addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => map.remove();
  }, []);

  // redraw markers when data or selection changes
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    for (const plane of aircraft) {
      L.marker([plane.lat, plane.lon], { icon: planeIcon(plane.heading, plane.id === selectedId, plane.onGround), title: plane.callsign })
        .on("click", () => setSelectedId(plane.id))
        .addTo(layer);
    }
  }, [aircraft, selectedId]);

  // simulated flights fly far from Almaty (Dubai, Istanbul…): zoom out once so they are visible
  const fitted = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !simulated || !aircraft.length || fitted.current) return;
    fitted.current = true;
    const bounds = L.latLngBounds([[RADAR_CENTER.lat, RADAR_CENTER.lon], ...aircraft.map((plane) => [plane.lat, plane.lon])]);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 8 });
  }, [aircraft, simulated]);

  const sorted = useMemo(() => [...aircraft].sort((a, b) => a.callsign.localeCompare(b.callsign)), [aircraft]);
  const selected = aircraft.find((plane) => plane.id === selectedId);

  function focus(plane) {
    setSelectedId(plane.id);
    mapRef.current?.setView([plane.lat, plane.lon], 10);
  }

  return (
    <div className="radar">
      <header className="page-head">
        <div>
          <h1>{t("radar.title")}</h1>
          <p className="page-head__sub">{t("radar.subtitle")}</p>
        </div>
        <p className="radar__meta" aria-live="polite">
          {loading ? t("state.loading") : updatedAt ? t("radar.updated", { time: formatTime(updatedAt, language), count: aircraft.length }) : ""}
        </p>
      </header>

      {(!online || simulated) && (
        <div className="notice" role="status">
          <Icon name={online ? "info" : "offline"} size={18} />
          <span>{!online ? t("radar.offline") : liveEmpty ? t("radar.simulatedEmpty", { source }) : t("radar.simulated")}</span>
        </div>
      )}

      <div className="radar__layout">
        <div className="radar__map" ref={mapNode} role="application" aria-label={t("radar.map")} />
        <aside className="radar__list" aria-label={t("radar.list")}>
          {selected && (
            <div className="radar__selected">
              <strong className="mono">{selected.callsign}</strong>
              <dl className="facts facts--compact">
                <div>
                  <dt>{t("radar.altitude")}</dt>
                  <dd>{selected.onGround ? t("radar.onGround") : t("units.meters", { m: new Intl.NumberFormat(language).format(selected.altitudeM) })}</dd>
                </div>
                <div>
                  <dt>{t("radar.speed")}</dt>
                  <dd>{t("units.kmh", { speed: selected.speedKmh })}</dd>
                </div>
                <div>
                  <dt>{t("radar.heading")}</dt>
                  <dd>{selected.heading}°</dd>
                </div>
                <div>
                  <dt>{selected.simulated ? t("filters.airline") : t("radar.country")}</dt>
                  <dd>{selected.country || "—"}</dd>
                </div>
              </dl>
              {selected.flightId && (
                <Link to={`/flights/${selected.flightId}`} className="radar__open">
                  {t("radar.openFlight")}
                </Link>
              )}
            </div>
          )}
          {!loading && !aircraft.length && <p className="muted">{t("radar.empty")}</p>}
          <ul>
            {sorted.map((plane) => (
              <li key={plane.id}>
                <button type="button" className={`radar__row ${plane.id === selectedId ? "is-selected" : ""}`} onClick={() => focus(plane)}>
                  <span className="mono">{plane.callsign}</span>
                  <span className="muted small">{plane.onGround ? t("radar.onGround") : t("units.meters", { m: Math.round(plane.altitudeM / 100) * 100 })}</span>
                </button>
              </li>
            ))}
          </ul>
          {source && !simulated && <p className="source">{t("radar.source", { source })}</p>}
          {simulated && <p className="source">{t("radar.sourceSimulated")}</p>}
        </aside>
      </div>
    </div>
  );
}
