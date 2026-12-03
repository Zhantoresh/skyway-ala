// fetch() for the free public APIs: timeout, AbortSignal, JSON, clear errors.
export class LiveApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "LiveApiError";
    this.status = status;
  }
}

export async function getJSON(url, { signal, timeoutMs = 9000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("Timeout", "TimeoutError")), timeoutMs);
  const onAbort = () => controller.abort(signal.reason);
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new LiveApiError(`${new URL(url).host} answered ${response.status}`, response.status);
    return await response.json();
  } catch (err) {
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    if (err instanceof LiveApiError) throw err;
    throw new LiveApiError(`${new URL(url).host} is not reachable`);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
