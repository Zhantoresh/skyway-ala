// error object → readable text (API errors, Firebase, live APIs)
export function errorText(error, t) {
  if (!error) return "";
  if (error.name === "NetworkError" || (typeof navigator !== "undefined" && !navigator.onLine)) return t("errors.network");
  if (error.name === "NotFoundError" || error.name === "TripNotFoundError") return t("errors.notFound");
  if (error.code === "permission-denied" || error === "permission-denied") return t("errors.permission");
  if (error.name === "ServiceUnavailableError") return t("auth.errors.notConfigured");
  return error.message ?? String(error);
}
