// The ONLY place that touches localStorage. Never throws (private mode, full storage, bad JSON).
const PREFIX = "skyway:";

export function loadJSON(key, fallback = undefined) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    if (value === undefined) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // storage full or unavailable: the app keeps working without saving
  }
}

export function removeByPrefix(prefix) {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX + prefix))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore
  }
}
