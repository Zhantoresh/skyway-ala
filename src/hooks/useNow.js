import { useSyncExternalStore } from "react";

// The current time, updated every `interval` ms — one shared timer per interval for all components.
// Used for flight statuses that change with time (boarding, departed…) and the departures board.
const clocks = new Map();

function clockFor(interval) {
  if (!clocks.has(interval)) {
    const clock = { now: Date.now(), listeners: new Set(), timer: null };
    clock.subscribe = (listener) => {
      clock.listeners.add(listener);
      if (!clock.timer) {
        clock.now = Date.now();
        clock.timer = setInterval(() => {
          clock.now = Date.now();
          clock.listeners.forEach((fn) => fn());
        }, interval);
      }
      return () => {
        clock.listeners.delete(listener);
        if (!clock.listeners.size) {
          clearInterval(clock.timer);
          clock.timer = null;
        }
      };
    };
    clock.get = () => clock.now;
    clocks.set(interval, clock);
  }
  return clocks.get(interval);
}

export function useNow(interval = 30_000) {
  const clock = clockFor(interval);
  return useSyncExternalStore(clock.subscribe, clock.get, clock.get);
}
