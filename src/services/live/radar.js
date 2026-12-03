import { flightsInWindow, statusAt } from "../api/data/schedule.js";
import { ORIGIN } from "../api/data/places.js";
import { getJSON } from "./http.js";

// Live aircraft around Almaty.
//   1) OpenSky Network REST API — anonymous access, a box of ≤ 25 square degrees costs 1 credit
//      (400 credits a day per IP), so the radar refreshes no more often than every 30 s.
//   2) adsb.fi open data — used when OpenSky is unreachable or out of credits
//      (through the proxy: adsb.lol → airplanes.live → adsb.fi, the same data format).
// Both are normalized to: { id, callsign, lat, lon, altitudeM, speedKmh, heading, onGround, country }
//
// Browsers block both services on other websites (CORS). With VITE_RADAR_PROXY set
// (our Cloudflare Worker, see proxy/radar-worker.js) the requests go through the proxy instead.
export const RADAR_CENTER = { lat: 43.3521, lon: 77.0405 };
const PROXY = (import.meta.env.VITE_RADAR_PROXY ?? "").replace(/\/$/, "");
export const radarProxyEnabled = Boolean(PROXY);

// Without a proxy a CORS block will not go away by itself: after a failed attempt the live
// sources are tried again only every 10 minutes (no stream of red errors in the console).
const RETRY_BLOCKED_MS = 10 * 60_000;
let blockedUntil = 0;
const BOX = { lamin: 41.6, lamax: 45.6, lomin: 74.0, lomax: 80.0 }; // 4° × 6° = 24 sq°

async function fromOpenSky(signal) {
  const query = new URLSearchParams(BOX).toString();
  const url = PROXY ? `${PROXY}/opensky?${query}` : `https://opensky-network.org/api/states/all?${query}`;
  const data = await getJSON(url, { signal });
  return (data.states ?? [])
    .filter((s) => s[5] != null && s[6] != null)
    .map((s) => ({
      id: s[0],
      callsign: (s[1] ?? "").trim() || s[0].toUpperCase(),
      country: s[2],
      lon: s[5],
      lat: s[6],
      altitudeM: Math.round(s[7] ?? s[13] ?? 0),
      onGround: Boolean(s[8]),
      speedKmh: Math.round((s[9] ?? 0) * 3.6),
      heading: Math.round(s[10] ?? 0),
    }));
}

async function fromAdsbFi(signal) {
  const { lat, lon } = RADAR_CENTER;
  const url = PROXY ? `${PROXY}/adsbfi` : `https://opendata.adsb.fi/api/v2/lat/${lat}/lon/${lon}/dist/250`;
  const data = await getJSON(url, { signal });
  const aircraft = (data.ac ?? data.aircraft ?? [])
    .filter((a) => a.lat != null && a.lon != null)
    .map((a) => ({
      id: a.hex,
      callsign: (a.flight ?? "").trim() || String(a.hex).toUpperCase(),
      country: a.r ?? "",
      lat: a.lat,
      lon: a.lon,
      altitudeM: a.alt_baro === "ground" ? 0 : Math.round((a.alt_baro ?? 0) * 0.3048),
      onGround: a.alt_baro === "ground",
      speedKmh: Math.round((a.gs ?? 0) * 1.852),
      heading: Math.round(a.track ?? 0),
    }));
  // through the proxy the answer may come from adsb.lol / airplanes.live / adsb.fi
  return { source: data.source ?? "adsb.fi", aircraft };
}

export class LiveSourcesBlockedError extends Error {
  constructor() {
    super("Live aircraft sources are blocked for this website");
    this.name = "LiveSourcesBlockedError";
  }
}

export async function getLiveAircraft({ signal } = {}) {
  if (Date.now() < blockedUntil) throw new LiveSourcesBlockedError();
  // OpenSky does not answer cloud servers (522 through the worker), so with the proxy the
  // ADS-B exchanges go first; without the proxy OpenSky is tried first.
  const sources = PROXY
    ? [["ADS-B exchanges", fromAdsbFi], ["OpenSky Network", fromOpenSkySource]]
    : [["OpenSky Network", fromOpenSkySource], ["adsb.fi", fromAdsbFi]];
  let lastError = null;
  for (const [name, load] of sources) {
    try {
      return await load(signal);
    } catch (err) {
      if (err.name === "AbortError") throw err;
      console.warn(`[Radar] ${name} is not reachable:`, err.message);
      lastError = err;
    }
  }
  if (!PROXY) {
    blockedUntil = Date.now() + RETRY_BLOCKED_MS;
    console.info("[Radar] showing the schedule model; live sources will be tried again in 10 minutes (set VITE_RADAR_PROXY to use the proxy)");
  }
  throw lastError;
}

async function fromOpenSkySource(signal) {
  return { source: "OpenSky Network", aircraft: await fromOpenSky(signal) };
}

// Fallback when no live source answers (blocked network, CORS, rate limit): the SkyWay flights
// that are in the air right now by the schedule, placed on the line ALA → destination by progress.
// The page clearly labels these positions as simulated.
const bearing = (from, to) => {
  const rad = (d) => (d * Math.PI) / 180;
  const y = Math.sin(rad(to.lon - from.lon)) * Math.cos(rad(to.lat));
  const x = Math.cos(rad(from.lat)) * Math.sin(rad(to.lat)) - Math.sin(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.cos(rad(to.lon - from.lon));
  return Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
};

export function simulatedAircraft(now = Date.now()) {
  return flightsInWindow(now)
    .filter((flight) => statusAt(flight, now) === "departed")
    .map((flight) => {
      const progress = (now - new Date(flight.estimatedDeparture).getTime()) / (flight.durationMin * 60_000);
      const to = flight.destination;
      const climb = Math.min(1, progress * 8, (1 - progress) * 8); // climb, cruise, descent
      return {
        id: flight.id,
        flightId: flight.id,
        callsign: flight.flightNumber.replace(" ", ""),
        country: flight.airline.name,
        lat: ORIGIN.lat + (to.lat - ORIGIN.lat) * progress,
        lon: ORIGIN.lon + (to.lon - ORIGIN.lon) * progress,
        altitudeM: Math.round(climb * 11000),
        onGround: false,
        speedKmh: Math.round(250 + climb * 580),
        heading: bearing(ORIGIN, to),
        simulated: true,
      };
    });
}