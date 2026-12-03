import { loadJSON, removeByPrefix, saveJSON } from "./storage.js";

/**
 * Response cache for API data (used by the useFetch hook).
 * Strategy: stale-while-revalidate + network-first fallback.
 *   - fresh entry (younger than ttl)   → returned at once, no request
 *   - stale entry                      → shown at once, a new request updates it in the background
 *   - request failed (offline)         → the last saved copy is shown with "saved at …"
 * Entries live in memory and in localStorage (last 60 keys), so pages opened before work offline.
 * invalidate(prefix) drops entries after a change (booking, refresh button, "clear cache").
 */
const memory = new Map();
const inFlight = new Map();
const INDEX_KEY = "cache:index";
const MAX_SAVED = 60;
let index = loadJSON(INDEX_KEY, []);

export function readCache(key) {
  if (memory.has(key)) return memory.get(key);
  const saved = loadJSON(`cache:${key}`);
  if (saved) memory.set(key, saved);
  return saved ?? null;
}

export function writeCache(key, data) {
  const entry = { data, savedAt: Date.now() };
  memory.set(key, entry);
  saveJSON(`cache:${key}`, entry);
  index = [key, ...index.filter((item) => item !== key)];
  for (const old of index.slice(MAX_SAVED)) saveJSON(`cache:${old}`, undefined);
  index = index.slice(0, MAX_SAVED);
  saveJSON(INDEX_KEY, index);
  return entry;
}

export function invalidate(prefix = "") {
  for (const key of [...memory.keys()]) if (key.startsWith(prefix)) memory.delete(key);
  for (const key of index.filter((item) => item.startsWith(prefix))) saveJSON(`cache:${key}`, undefined);
  index = index.filter((item) => !item.startsWith(prefix));
  saveJSON(INDEX_KEY, index);
  if (!prefix) removeByPrefix("cache:");
}

export const cacheSize = () => index.length;

// One request per key at a time: components asking for the same data share one request.
// Each user gets release(); the request is cancelled only when nobody needs it any more.
export function sharedRequest(key, fetcher) {
  let entry = inFlight.get(key);
  if (!entry) {
    const controller = new AbortController();
    entry = { controller, users: 0, promise: null, settled: false };
    const current = entry;
    entry.promise = fetcher(controller.signal).finally(() => {
      current.settled = true;
      if (inFlight.get(key) === current) inFlight.delete(key);
    });
    inFlight.set(key, entry);
  }
  entry.users += 1;
  const current = entry;
  let released = false;
  return {
    promise: current.promise,
    release() {
      if (released) return;
      released = true;
      current.users -= 1;
      if (current.users === 0) {
        if (!current.settled) current.controller.abort(); // nobody waits for it any more
        if (inFlight.get(key) === current) inFlight.delete(key);
      }
    },
  };
}