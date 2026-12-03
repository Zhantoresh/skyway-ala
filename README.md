# SkyWay ALA — Almaty International Airport passenger companion

Explore departures from Almaty, plan trips, book seats and travel together with friends and family.

**Live:** https://zhantoresh.github.io/skyway-ala/ · **Repository:** https://github.com/Zhantoresh/skyway-ala

React end-term project (KBTU, 2026) — Zhantore.

![Home: live split-flap departures board](docs/screens/home.jpg)

## Features

| Area | What it does |
| --- | --- |
| Departures board | The Home page shows the next departures on a split-flap board; statuses change with time (check-in → boarding → final call → departed). |
| Flights (primary entity) | 300+ flights from ALA for two weeks. Debounced search in 3 languages, 9 filters, sorting by 5 fields, page size 10/20/50, pagination. Everything is in the URL. |
| Flight details | Boarding-pass layout, timeline, 10+ fields, fares in KZT/USD/EUR/RUB (live rates), live weather at the destination, add to Google Calendar / .ics, "follow my flight" link. |
| Trips (secondary entity) | Full CRUD with validation. Members with roles: **organizer** (edits, invites), **companion** (books into the trip, proposes changes), **viewer** (read-only). Invite links, proposals the organizer accepts or rejects — all realtime. |
| Booking (business operation) | Seat map of the real cabin layout, seat extras, one Firestore **transaction**: takes the seat, creates the booking, adds a leg to the trip and increases its spent budget. Cancel does the reverse. Online check-in 24 h before → QR boarding pass. |
| Dashboard | Personal: 6 stats + 3 clickable breakdowns that filter the bookings table. Airport today (API aggregation): 5 stats + 3 breakdowns that open the filtered flight list. |
| Calendar | Month view of trips and flights. Drag a trip to move it: the organizer moves it, a companion's drag becomes a proposal. Export everything to .ics. |
| Live radar | Real aircraft around Almaty (OpenSky Network, fallback adsb.fi) on an OpenStreetMap map, refreshed every 30 s. |
| Follow my flight | Public link for family: no account, live status, gate, times and a message. |
| Notifications | Bell with in-app notifications (bookings, check-in open, boarding, delays, new members, proposals), optional system notifications through the service worker, optional e-mail confirmations (EmailJS). |
| Profile | Account info, stats, activity timeline, bookings (upcoming / past / cancelled), saved flights. |
| PWA | Installable, versioned app-shell pre-cache, data caching, offline page, online/offline indicator, update banner. |
| i18n & themes | Қазақша / Русский / English (plural rules per language). Themes: Day, Night shift, New Year (snow), Neon Night (retro-wave). |
| Bot protection | Honeypot + minimum form time on signup; optional Firebase App Check with reCAPTCHA v3. |

| | |
| --- | --- |
| ![Flights](docs/screens/flights.jpg) | ![Flight details](docs/screens/flight-details.jpg) |
| ![Seat map](docs/screens/booking.jpg) | ![Boarding pass](docs/screens/boarding-pass.jpg) |
| ![Trip with roles and proposals](docs/screens/trip-collab.jpg) | ![Dashboard](docs/screens/dashboard.jpg) |

![Themes](docs/screens/themes.jpg)

## Tech stack

React 19 · Vite 8 · React Router 8 (hash routes for GitHub Pages) · Redux Toolkit · React Context ·
Firebase Auth + Firestore · Leaflet · qrcode · hand-written Service Worker · Vitest · oxlint.

## Setup

```bash
git clone https://github.com/Zhantoresh/skyway-ala.git
cd skyway-ala
npm install
cp .env.example .env.local     # then fill in the Firebase values
npm run dev                    # http://localhost:5173/skyway-ala/
```

Other scripts: `npm run build`, `npm run preview` (test the PWA here), `npm test`, `npm run lint`, `npm run deploy` (GitHub Pages).

Without Firebase keys the public part (board, flights, details, radar, settings) still works; accounts show "not configured".

### Firebase

1. Create a project, add a **Web app**, copy its config into `.env.local`.
2. Authentication → Sign-in method: **Email/Password** and **Google**. Settings → Authorized domains: add `zhantoresh.github.io`.
3. Firestore → create database (production mode) → Rules: paste [`firestore.rules`](firestore.rules) and publish
   (or `firebase deploy --only firestore:rules`). No composite indexes are needed.

### Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | yes | Firebase web app config |
| `VITE_RECAPTCHA_SITE_KEY` | no | Firebase App Check (reCAPTCHA v3) |
| `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY` | no | Booking confirmation e-mails |
| `VITE_RADAR_PROXY` | no | URL of the Cloudflare Worker from [`proxy/radar-worker.js`](proxy/radar-worker.js): OpenSky and adsb.fi block browser requests from other sites (CORS), the worker forwards them. Without it the radar shows SkyWay flights in the air by the schedule (clearly labelled). |

Firebase web keys are public by design; the data is protected by the security rules.

## API documentation

### 1. Flights API — primary entity (`src/services/api/flightsApi.js`)

An **extended Fake API** that behaves like a REST server: every call returns a Promise after a network delay, accepts an `AbortSignal`, fails with `NetworkError` when the device is offline, and does search / filtering / sorting / pagination **on the "server"** from query parameters. The schedule is generated deterministically from a real-looking weekly timetable (`src/services/api/data/`), so a flight id can always be rebuilt.

`GET /flights` → `getFlights(params, { signal })`

| Param | Example | Meaning |
| --- | --- | --- |
| `q` | `Стамбул`, `istanbul`, `KC 911`, `TR` | text search: flight number, airline, city in kk/ru/en, IATA, country code |
| `airline` | `KC,FS` | airline codes |
| `region` | `domestic,europe` | `domestic` `cis` `europe` `middleEast` `asia` |
| `status` | `boarding,delayed` | `scheduled` `checkin` `boarding` `final` `delayed` `departed` `landed` `cancelled` |
| `terminal` | `I` | `D` domestic, `I` international |
| `date` | `2026-12-05` | departure date (Almaty) |
| `maxPrice` | `80000` | economy fare ≤ (KZT) |
| `minSeats` | `2` | free seats ≥ |
| `time` | `evening` | `night` `morning` `day` `evening` |
| `past` | `1` | also flights that left more than 2 h ago |
| `sort` / `order` | `price` / `desc` | `departure` `price` `duration` `flightNumber` `distance` |
| `page` / `pageSize` | `2` / `20` | page size 10, 20 or 50 |

Response: `{ items: FlightSummary[], total, page, pageSize, totalPages, dates }`. Invalid params are ignored like a tolerant server.

`GET /flights/:id` → `getFlightById(id, { signal })` → `Flight`, or `NotFoundError` (status 404).

```
Flight {
  id "KC911-20261205", flightNumber "KC 911", airline { code, name, color },
  origin { iata: "ALA", name }, destination { iata, name {en,ru,kk}, country, region, lat, lon },
  date, scheduledDeparture, estimatedDeparture, estimatedArrival (ISO), delayMin, cancelled, status,
  durationMin, distanceKm, co2Kg, onTimeRate, aircraft { code, name }, terminal, gate, checkInDesks,
  prices { economy, business, currency }, totalSeats, seatsAvailable, soldSeats[], baggage { cabinKg, checkedKg }
}
```

`GET /stats/airport?date=` → `getAirportStats(date)` → `{ total, delayed, cancelled, averageDelayMin, seatsAvailable, byStatus, byRegion, byAirline, byHour[24], dates }` (aggregated on the "server").

### 2. Trips — secondary entity (Firestore `trips/{tripId}`, `src/services/firebase/trips.js`)

```
Trip { title (3–60), destination?, startDate, endDate (≥ start, ≤ 60 days), budget (0…50 000 000), note (≤ 500),
       status planning|booked|completed|cancelled, ownerUid, ownerName,
       members { [uid]: { role organizer|companion|viewer, name } }, memberUids[], legs[], spent, createdAt, updatedAt }
```

`subscribeTrips(uid)` (realtime) · `createTrip` · `updateTrip` · `moveTrip` · `deleteTrip` · `createInvite(trip, role)` → `invites/{code}` · `joinTrip(code)` · `changeMemberRole` · `removeMember` ·
`subscribeProposals` · `proposeChange` · `resolveProposal(trip, proposal, accept)` → `trips/{id}/proposals/{id}`.
Validation lives in `src/services/schemas/trip.js` and is used by the form and the service.

### 3. Bookings — business operation (Firestore, `src/services/firebase/bookings.js`)

`bookSeat({ user, flight, seat, cabin, price, passenger, trip })` runs **one transaction**:
check the seat is free (`flightSeats/{flightId}/seats/{seat}`) → take it → create `bookings/{id}` → if a trip is chosen, add a leg to `trips/{tripId}.legs` and increase `spent` (only organizer/companion may).
`cancelBooking(booking)` frees the seat, marks the booking cancelled and removes the leg. `checkIn(booking)` (24 h → 1 h before).

```
Booking { uid, passenger, email, flightId, flightNumber, destination, departure, seat, cabin, price,
          tripId|null, status confirmed|cancelled, checkedIn, checkedInAt, createdAt }
```

### 4. Other data

`users/{uid}` profile · `users/{uid}/favorites/{flightId}` saved flights (guests: localStorage) · `shares/{token}` public "follow my flight" links (get by id only, never listed).

### 5. Live public APIs (no keys)

| Service | Used for |
| --- | --- |
| [Open-Meteo](https://open-meteo.com) | current weather + 7-day forecast at the destination |
| [currency-api](https://github.com/fawazahmed0/exchange-api) (jsDelivr) | KZT → USD/EUR/RUB |
| [OpenSky Network](https://opensky-network.org) / [adsb.fi](https://adsb.fi) | live aircraft positions (radar) |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | map tiles |

All of them fail gracefully: the page shows a message and the rest keeps working.

## Architecture

```
src/
  router.jsx            routes: nested, shared layouts, dynamic, protected, lazy, 404
  main.jsx              providers, service worker registration
  pages/                one component per page (+ trips/, profile/ sub-folders)
  components/           layout/ (shell, top bar, auth guard), ui/ (forms, loaders, states, modal…),
                        flights/, trips/, board/
  hooks/                useFetch, useDebounce, useFlights, useBooking, useTrips, useFavorites, useLiveData,
                        useFlightWatcher, useNow, useOnlineStatus, useAuth, useTranslation…
  services/             api/ (Flights API + data), firebase/ (auth, trips, bookings…), live/ (weather, rates,
                        radar, e-mail), schemas/ (validation), cache.js, storage.js, calendar.js, notify.js
  store/                Redux Toolkit: settings, favorites, trips, bookings, notifications, toasts + listeners
  context/              AuthContext + AuthProvider
  i18n/                 kk / ru / en dictionaries, formatting (Almaty time, money)
  styles/               tokens (4 themes), base, layout, components, pages
public/sw.js            service worker
```

**Routing.** `AppShell` is the shared layout (rail / bottom tabs, top bar, connection bar); `RequireAuth` is a layout route that protects `/trips/*`, `/dashboard`, `/calendar`, `/profile/*`, `/join/:code` and `/flights/:id/book`; `ProfileLayout` is a nested layout with tabs. Dynamic routes: `/flights/:flightId`, `/trips/:tripId`, `/profile/bookings/:bookingId`, `/follow/:token`, `/join/:code`. 18 pages are loaded with `React.lazy` + `Suspense`. `*` → custom 404.

**State.** Redux Toolkit for shared client state (settings, favorites, trips, bookings, notifications, toasts); side effects (saving, toasts, notifications, e-mail) are in listener middleware. Auth is in React Context. Server data that is only read (flights, stats, weather) goes through `useFetch` with a cache. Form inputs and open menus are local `useState`.

**Data fetching (`useFetch`).** Cache key per request; identical requests are shared (`sharedRequest`), the previous request is aborted when the key changes, and a request id makes sure only the latest answer is shown (try *Settings → Slow, unstable network*). Strategy: stale-while-revalidate with a TTL, network-first fallback to the saved copy when offline; `invalidate(prefix)` after a booking or from Settings.

**Search UX.** The search box is local state → `useDebounce` (400 ms) → URL (`replace`, no history spam). Filters, sort, page and page size write to the URL with `useSearchParams`; the list reads only the URL, so refresh and Back/Forward restore everything.

**PWA.** `public/sw.js`: the build plugin in `vite.config.js` injects the list of built files and a content hash → versioned pre-cache of the whole app shell (cache-first); navigation → cached `index.html`, `offline.html` as last resort; Open-Meteo and currency rates → network-first with cache fallback; map tiles → cache-first (max 300); Firebase is never cached by the SW (Firestore has its own IndexedDB cache). New versions wait for the "Update" banner.

**Security.** `firestore.rules`: personal data only for its owner; trips only for members; companions may change only legs/spent/status; joining requires a valid invite for exactly that role; a seat document can be created only once.

## Tests

`npm test` — Flights API (search, filters, sorting, pagination, invalid params, 404, statuses over time), booking rules and seat prices, validation, calendar export, optimistic favorites.

## Credits

Schedule and fares are simulated for the project. Weather © Open-Meteo, rates © fawazahmed0/exchange-api, aircraft © OpenSky Network / adsb.fi, map © OpenStreetMap contributors. Airline names are used only to label the simulated flights.
