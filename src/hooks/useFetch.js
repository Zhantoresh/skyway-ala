import { useCallback, useEffect, useRef, useState } from "react";
import { readCache, sharedRequest, writeCache } from "../services/cache.js";

/**
 * Data-fetching hook: { data, error, loading, refreshing, savedAt, fromCache, refetch }
 *   key      string — same key = same data (cache key, shared request). null = do not fetch.
 *   fetcher  (signal) => Promise
 *   ttl      ms the cached copy counts as fresh (default 60 s)
 * Protection against races: every request has an id; an answer that is not the latest is ignored,
 * and the previous request is aborted when the key changes (typing in search, paging fast…).
 */
export function useFetch(key, fetcher, { ttl = 60_000 } = {}) {
  const [state, setState] = useState(() => initialState(key));
  const [reloadToken, setReloadToken] = useState(0);
  const fetcherRef = useRef(fetcher);
  const latestRequest = useRef(0);
  const forceRef = useRef(false);

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  // a new key shows its cached copy (if any) right away
  const [prevKey, setPrevKey] = useState(key);
  if (key !== prevKey) {
    setPrevKey(key);
    setState(initialState(key));
  }

  useEffect(() => {
    if (key == null) return undefined;
    const cached = readCache(key);
    const isFresh = cached && Date.now() - cached.savedAt < ttl;
    const force = forceRef.current;
    forceRef.current = false;
    if (isFresh && !force) {
      setState({ data: cached.data, error: null, loading: false, refreshing: false, savedAt: cached.savedAt, fromCache: false });
      return undefined;
    }

    const requestId = ++latestRequest.current;
    setState((prev) => ({ ...prev, loading: !prev.data, refreshing: Boolean(prev.data), error: null }));
    const request = sharedRequest(key, (signal) => fetcherRef.current(signal));

    request.promise.then(
      (data) => {
          if (requestId !== latestRequest.current) {
          console.info(`[useFetch] ignored a late answer for ${key}`); // an older answer came late
          return;
        }
        const entry = writeCache(key, data);
        setState({ data, error: null, loading: false, refreshing: false, savedAt: entry.savedAt, fromCache: false });
      },
      (error) => {
        if (requestId !== latestRequest.current || error?.name === "AbortError") return;
        const saved = readCache(key);
        // network-first fallback: offline → show the last saved copy (but never for "not found")
        if (saved && error?.status !== 404) {
          setState({ data: saved.data, error, loading: false, refreshing: false, savedAt: saved.savedAt, fromCache: true });
        } else {
          setState({ data: null, error, loading: false, refreshing: false, savedAt: null, fromCache: false });
        }
      },
    );
    return () => request.release();
  }, [key, ttl, reloadToken]);

  const refetch = useCallback(() => {
    forceRef.current = true;
    setReloadToken((token) => token + 1);
  }, []);
  return { ...state, refetch };
}

function initialState(key) {
  const cached = key == null ? null : readCache(key);
  return {
    data: cached?.data ?? null,
    error: null,
    loading: key != null && !cached,
    refreshing: false,
    savedAt: cached?.savedAt ?? null,
    fromCache: false,
  };
}
