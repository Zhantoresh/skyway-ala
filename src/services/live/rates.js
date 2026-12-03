import { getJSON } from "./http.js";

// Exchange rates from the free currency-api by fawazahmed0 (jsDelivr CDN, no key, updated daily).
// Prices in the app are in tenge (KZT); the passenger can see them in USD / EUR / RUB too.
//   → { date: "2026-12-02", rates: { kzt: 1, usd: 0.00196, eur: …, rub: … } }
export const CURRENCIES = ["kzt", "usd", "eur", "rub"];

const SOURCES = [
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/kzt.min.json",
  "https://latest.currency-api.pages.dev/v1/currencies/kzt.min.json", // official fallback mirror
];

export async function getRates({ signal } = {}) {
  let lastError;
  for (const url of SOURCES) {
    try {
      const data = await getJSON(url, { signal });
      const rates = { kzt: 1 };
      for (const code of CURRENCIES) if (data.kzt?.[code]) rates[code] = data.kzt[code];
      return { date: data.date, rates };
    } catch (err) {
      if (err.name === "AbortError") throw err;
      lastError = err;
    }
  }
  throw lastError;
}
