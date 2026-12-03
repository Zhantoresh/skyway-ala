import { useEffect, useState } from "react";
import { getLiveAircraft, simulatedAircraft } from "../services/live/radar.js";
import { getRates } from "../services/live/rates.js";
import { getWeather } from "../services/live/weather.js";
import { useFetch } from "./useFetch.js";

// Weather at a destination (Open-Meteo), cached 30 min.
export function useWeather(place) {
  const key = place ? `weather:${place.lat.toFixed(2)},${place.lon.toFixed(2)}` : null;
  return useFetch(key, (signal) => getWeather(place, { signal }), { ttl: 30 * 60_000 });
}

// Exchange rates for KZT (currency-api), cached 6 h.
export function useRates(enabled = true) {
  return useFetch(enabled ? "rates:kzt" : null, (signal) => getRates({ signal }), { ttl: 6 * 3600_000 });
}

// Live aircraft around Almaty, refreshed every 30 s while the page is visible.
export function useLiveRadar(intervalMs = 30_000) {
  const [state, setState] = useState({ aircraft: [], source: null, updatedAt: null, error: null, loading: true, simulated: false, liveEmpty: false });

  useEffect(() => {
    let controller = null;
    let timer = null;
    let stopped = false;

    async function load() {
      if (document.visibilityState !== "visible") return schedule();
      controller = new AbortController();
      try {
        const result = await getLiveAircraft({ signal: controller.signal });
        if (stopped) return schedule();
        if (result.aircraft.length) {
          setState({ ...result, updatedAt: Date.now(), error: null, loading: false, simulated: false, liveEmpty: false });
        } else {
          // the live source works but sees no aircraft near Almaty (night, few receivers):
          // show the schedule model instead of an empty map, and keep asking the live source
          setState({ aircraft: simulatedAircraft(Date.now()), source: result.source, updatedAt: Date.now(), error: null, loading: false, simulated: true, liveEmpty: true });
        }
      } catch (error) {
        // no live source: show SkyWay flights in the air by the schedule (labelled as simulated)
        if (!stopped && error.name !== "AbortError") {
          setState({ aircraft: simulatedAircraft(Date.now()), source: null, updatedAt: Date.now(), error, loading: false, simulated: true, liveEmpty: false });
        }
      }
      return schedule();
    }
    function schedule() {
      if (!stopped) timer = setTimeout(load, intervalMs);
    }

    load();
    return () => {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [intervalMs]);

  return state;
}