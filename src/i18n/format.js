import { localeOf } from "./index.js";

// All airport times are shown in Almaty time (UTC+5). "Etc/GMT-5" is a fixed UTC+5 zone,
// so the result does not depend on the passenger's own time zone or an old tz database.
const ZONE = "Etc/GMT-5";
const cache = new Map();

// Browsers ship little Kazakh locale data (months come out as "М12"), so month and weekday
// names for Kazakh are taken from these lists; numbers and order still come from Intl.
const KK_MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
const KK_WEEKDAYS = { short: ["дс", "сс", "ср", "бс", "жм", "сб", "жс"], long: ["дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі", "жексенбі"] };

function kazakhFormatter(options) {
  const numeric = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, ...options, month: options.month ? "numeric" : undefined, weekday: options.weekday ? "short" : undefined });
  const weekdayIndex = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, weekday: "short" });
  const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return {
    format(date) {
      const parts = Object.fromEntries(numeric.formatToParts(date).map((part) => [part.type, part.value]));
      const pieces = [];
      if (options.weekday) pieces.push(KK_WEEKDAYS[options.weekday === "long" ? "long" : "short"][order.indexOf(weekdayIndex.format(date))] + ",");
      const month = KK_MONTHS[Number(parts.month) - 1];
      if (options.year && !options.day) return `${month} ${parts.year}`; // month view: "желтоқсан 2026"
      if (options.year) pieces.push(`${parts.year} ж.`);
      if (options.day) pieces.push(String(Number(parts.day)));
      if (options.month) pieces.push(month);
      if (options.hour) pieces.push(`${parts.hour}:${parts.minute}`);
      return pieces.join(" ");
    },
  };
}

function formatter(language, options) {
  const key = language + JSON.stringify(options);
  if (!cache.has(key)) {
    const useKazakh = language === "kk" && (options.month || options.weekday);
    cache.set(key, useKazakh ? kazakhFormatter(options) : new Intl.DateTimeFormat(localeOf(language), { timeZone: ZONE, ...options }));
  }
  return cache.get(key);
}

export const formatTime = (iso, language) => formatter(language, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
export const formatDate = (iso, language) => formatter(language, { day: "numeric", month: "short" }).format(new Date(iso));
export const formatDay = (iso, language) => formatter(language, { weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
export const formatFullDate = (iso, language) => formatter(language, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
export const formatDateTime = (iso, language) => formatter(language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
export const formatMonth = (isoDate, language) => {
  const text = formatter(language, { month: "long", year: "numeric" }).format(new Date(`${isoDate}T12:00:00+05:00`));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
export const formatLongDate = (iso, language) => formatter(language, { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
// "2026-12-05" (calendar date) → "5 Dec"
export const formatIsoDate = (isoDate, language, long = false) =>
  formatter(language, long ? { weekday: "short", day: "numeric", month: "long" } : { day: "numeric", month: "short" }).format(new Date(`${isoDate}T12:00:00+05:00`));

export function formatMoney(amount, language, currency = "KZT") {
  return new Intl.NumberFormat(localeOf(language), {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: currency.toUpperCase() === "KZT" || currency.toUpperCase() === "RUB" ? 0 : 2,
  }).format(amount);
}

export const formatNumber = (value, language) => new Intl.NumberFormat(localeOf(language)).format(value);

export function formatDuration(minutes, t) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? t("units.hm", { h, m: String(m).padStart(2, "0") }) : t("units.m", { m });
}

// city name in the passenger's language
export const cityName = (place, language) => place?.name?.[language] ?? place?.name?.en ?? place?.iata ?? "";

export function countryName(code, language) {
  try {
    return new Intl.DisplayNames([localeOf(language)], { type: "region" }).of(code);
  } catch {
    return code;
  }
}
