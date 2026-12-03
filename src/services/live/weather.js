import { getJSON } from "./http.js";

// Open-Meteo (https://open-meteo.com) — free, no key. Current weather + 7-day forecast at a city.
//   → { current: { temperature, code, windKmh }, daily: [{ date, code, min, max }], timezone }
export async function getWeather({ lat, lon }, { signal } = {}) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    "&current=temperature_2m,weather_code,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7";
  const data = await getJSON(url, { signal });
  return {
    timezone: data.timezone,
    current: {
      temperature: Math.round(data.current.temperature_2m),
      code: data.current.weather_code,
      windKmh: Math.round(data.current.wind_speed_10m),
    },
    daily: data.daily.time.map((date, i) => ({
      date,
      code: data.daily.weather_code[i],
      min: Math.round(data.daily.temperature_2m_min[i]),
      max: Math.round(data.daily.temperature_2m_max[i]),
    })),
  };
}

// WMO weather code → icon + i18n key
export function weatherKind(code) {
  if (code === 0) return { icon: "☀️", key: "clear" };
  if (code <= 2) return { icon: "🌤️", key: "partly" };
  if (code === 3) return { icon: "☁️", key: "cloudy" };
  if (code <= 48) return { icon: "🌫️", key: "fog" };
  if (code <= 67 || (code >= 80 && code <= 82)) return { icon: "🌧️", key: "rain" };
  if (code <= 77 || code === 85 || code === 86) return { icon: "🌨️", key: "snow" };
  return { icon: "⛈️", key: "storm" };
}
