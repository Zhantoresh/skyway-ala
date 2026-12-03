// Cloudflare Worker — CORS proxy for the live radar (free plan is enough).
// OpenSky and the ADS-B exchanges do not allow requests from other websites, so the browser asks
// this worker, the worker asks the service and returns the answer with an "allow" header.
// Only fixed addresses are proxied — it is not an open proxy.
//
//   GET /opensky   → OpenSky Network states around Almaty
//   GET /adsbfi    → aircraft within 250 NM of ALA (the maximum these services allow): tries adsb.lol, airplanes.live, adsb.fi
//                    (some of them block cloud servers) and returns the first answer + "source"
const ALLOWED_ORIGINS = ["https://zhantoresh.github.io", "http://localhost:5173", "http://localhost:4173"];
const LAT = 43.3521;
const LON = 77.0405;
const ADSB_SOURCES = [
  ["adsb.lol", `https://api.adsb.lol/v2/point/${LAT}/${LON}/250`],
  ["airplanes.live", `https://api.airplanes.live/v2/point/${LAT}/${LON}/250`],
  ["adsb.fi", `https://opendata.adsb.fi/api/v2/lat/${LAT}/lon/${LON}/dist/250`],
];

async function getJson(url) {
  const response = await fetch(url, { headers: { "User-Agent": "SkyWay-ALA student project", Accept: "application/json" }, cf: { cacheTtl: 20 } });
  if (!response.ok) throw new Error(`${response.status}`);
  return response.json(); // a Cloudflare "you have been blocked" HTML page fails here too
}

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") ?? "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      Vary: "Origin",
    };
    const json = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "public, max-age=20" } });
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/"; // "/adsbfi/" works too

    if (path === "/") return new Response("SkyWay ALA radar proxy. Use /adsbfi or /opensky", { headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" } });

    if (path === "/opensky") {
      try {
        return json(await getJson("https://opensky-network.org/api/states/all?lamin=41.6&lamax=45.6&lomin=74&lomax=80"));
      } catch (err) {
        return json({ error: `OpenSky: ${err.message}` }, 502);
      }
    }

    if (path === "/adsbfi") {
      const errors = [];
      for (const [name, sourceUrl] of ADSB_SOURCES) {
        try {
          const data = await getJson(sourceUrl);
          return json({ ...data, source: name });
        } catch (err) {
          errors.push(`${name}: ${err.message}`);
        }
      }
      return json({ error: "no ADS-B source answered", details: errors }, 502);
    }

    return new Response(`Not found: ${path}. Use /adsbfi or /opensky`, { status: 404, headers: cors });
  },
};