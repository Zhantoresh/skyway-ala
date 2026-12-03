// Reference data for the simulated flight schedule.
// Names are stored in three languages so the API can search in any of them
// and the UI shows the city in the language the passenger picked.

export const ORIGIN = {
  iata: "ALA",
  name: { en: "Almaty", ru: "Алматы", kk: "Алматы" },
  airport: { en: "Almaty International Airport", ru: "Международный аэропорт Алматы", kk: "Алматы халықаралық әуежайы" },
  lat: 43.3521,
  lon: 77.0405,
};

// region is one of: domestic, cis, europe, middleEast, asia
export const DESTINATIONS = {
  NQZ: { name: { en: "Astana", ru: "Астана", kk: "Астана" }, country: "KZ", region: "domestic", lat: 51.0222, lon: 71.4669 },
  CIT: { name: { en: "Shymkent", ru: "Шымкент", kk: "Шымкент" }, country: "KZ", region: "domestic", lat: 42.3642, lon: 69.4789 },
  SCO: { name: { en: "Aktau", ru: "Актау", kk: "Ақтау" }, country: "KZ", region: "domestic", lat: 43.8601, lon: 51.0919 },
  GUW: { name: { en: "Atyrau", ru: "Атырау", kk: "Атырау" }, country: "KZ", region: "domestic", lat: 47.1219, lon: 51.8214 },
  AKX: { name: { en: "Aktobe", ru: "Актобе", kk: "Ақтөбе" }, country: "KZ", region: "domestic", lat: 50.2458, lon: 57.2067 },
  KGF: { name: { en: "Karaganda", ru: "Караганда", kk: "Қарағанды" }, country: "KZ", region: "domestic", lat: 49.6708, lon: 73.3344 },
  UKK: { name: { en: "Oskemen", ru: "Усть-Каменогорск", kk: "Өскемен" }, country: "KZ", region: "domestic", lat: 50.0366, lon: 82.4942 },
  KZO: { name: { en: "Kyzylorda", ru: "Кызылорда", kk: "Қызылорда" }, country: "KZ", region: "domestic", lat: 44.7069, lon: 65.5925 },
  HSA: { name: { en: "Turkistan", ru: "Туркестан", kk: "Түркістан" }, country: "KZ", region: "domestic", lat: 43.3133, lon: 68.5497 },
  PWQ: { name: { en: "Pavlodar", ru: "Павлодар", kk: "Павлодар" }, country: "KZ", region: "domestic", lat: 52.195, lon: 77.0739 },
  TAS: { name: { en: "Tashkent", ru: "Ташкент", kk: "Ташкент" }, country: "UZ", region: "cis", lat: 41.2579, lon: 69.2812 },
  FRU: { name: { en: "Bishkek", ru: "Бишкек", kk: "Бішкек" }, country: "KG", region: "cis", lat: 43.0613, lon: 74.4776 },
  DYU: { name: { en: "Dushanbe", ru: "Душанбе", kk: "Душанбе" }, country: "TJ", region: "cis", lat: 38.5433, lon: 68.825 },
  TBS: { name: { en: "Tbilisi", ru: "Тбилиси", kk: "Тбилиси" }, country: "GE", region: "cis", lat: 41.6692, lon: 44.9547 },
  GYD: { name: { en: "Baku", ru: "Баку", kk: "Баку" }, country: "AZ", region: "cis", lat: 40.4675, lon: 50.0467 },
  EVN: { name: { en: "Yerevan", ru: "Ереван", kk: "Ереван" }, country: "AM", region: "cis", lat: 40.1473, lon: 44.3959 },
  OVB: { name: { en: "Novosibirsk", ru: "Новосибирск", kk: "Новосібір" }, country: "RU", region: "cis", lat: 55.0126, lon: 82.6507 },
  IST: { name: { en: "Istanbul", ru: "Стамбул", kk: "Ыстамбұл" }, country: "TR", region: "europe", lat: 41.2753, lon: 28.7519 },
  AYT: { name: { en: "Antalya", ru: "Анталья", kk: "Анталья" }, country: "TR", region: "europe", lat: 36.8987, lon: 30.8005 },
  FRA: { name: { en: "Frankfurt", ru: "Франкфурт", kk: "Франкфурт" }, country: "DE", region: "europe", lat: 50.0379, lon: 8.5622 },
  LHR: { name: { en: "London", ru: "Лондон", kk: "Лондон" }, country: "GB", region: "europe", lat: 51.47, lon: -0.4543 },
  VIE: { name: { en: "Vienna", ru: "Вена", kk: "Вена" }, country: "AT", region: "europe", lat: 48.1103, lon: 16.5697 },
  DXB: { name: { en: "Dubai", ru: "Дубай", kk: "Дубай" }, country: "AE", region: "middleEast", lat: 25.2532, lon: 55.3657 },
  AUH: { name: { en: "Abu Dhabi", ru: "Абу-Даби", kk: "Әбу-Даби" }, country: "AE", region: "middleEast", lat: 24.433, lon: 54.6511 },
  DOH: { name: { en: "Doha", ru: "Доха", kk: "Доха" }, country: "QA", region: "middleEast", lat: 25.2731, lon: 51.6081 },
  JED: { name: { en: "Jeddah", ru: "Джидда", kk: "Жидда" }, country: "SA", region: "middleEast", lat: 21.6796, lon: 39.1565 },
  DEL: { name: { en: "Delhi", ru: "Дели", kk: "Дели" }, country: "IN", region: "asia", lat: 28.5562, lon: 77.1 },
  PEK: { name: { en: "Beijing", ru: "Пекин", kk: "Бейжің" }, country: "CN", region: "asia", lat: 40.0799, lon: 116.6031 },
  URC: { name: { en: "Urumqi", ru: "Урумчи", kk: "Үрімші" }, country: "CN", region: "asia", lat: 43.9071, lon: 87.4742 },
  ICN: { name: { en: "Seoul", ru: "Сеул", kk: "Сеул" }, country: "KR", region: "asia", lat: 37.4602, lon: 126.4407 },
  BKK: { name: { en: "Bangkok", ru: "Бангкок", kk: "Бангкок" }, country: "TH", region: "asia", lat: 13.69, lon: 100.7501 },
  HKT: { name: { en: "Phuket", ru: "Пхукет", kk: "Пхукет" }, country: "TH", region: "asia", lat: 8.1132, lon: 98.3169 },
  MLE: { name: { en: "Malé", ru: "Мале", kk: "Мале" }, country: "MV", region: "asia", lat: 4.1918, lon: 73.5291 },
};

export const REGIONS = ["domestic", "cis", "europe", "middleEast", "asia"];

export const AIRLINES = {
  KC: { code: "KC", name: "Air Astana", color: "#7a5c2e" },
  FS: { code: "FS", name: "FlyArystan", color: "#d4202c" },
  DV: { code: "DV", name: "SCAT Airlines", color: "#1b4f9c" },
  IQ: { code: "IQ", name: "Qazaq Air", color: "#00a3a6" },
  TK: { code: "TK", name: "Turkish Airlines", color: "#c8102e" },
  FZ: { code: "FZ", name: "flydubai", color: "#0c3b6e" },
  HY: { code: "HY", name: "Uzbekistan Airways", color: "#1d6fb8" },
  CZ: { code: "CZ", name: "China Southern", color: "#2a6db5" },
};

// Great-circle distance in km (haversine).
export function distanceKm(from, to) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const dLat = rad(to.lat - from.lat);
  const dLon = rad(to.lon - from.lon);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}
