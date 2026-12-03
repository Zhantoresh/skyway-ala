import { Link } from "react-router";
import FlightRow from "../../components/flights/FlightRow.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import StateMessage from "../../components/ui/StateMessage.jsx";
import { errorText } from "../../components/ui/errorText.js";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.js";
import { useFavorites } from "../../hooks/useFavorites.js";
import { useFetch } from "../../hooks/useFetch.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { getFlightsByIds } from "../../services/api/flightsApi.js";

export default function FavoritesPage() {
  const { t } = useTranslation();
  const { ids, status } = useFavorites();
  useDocumentTitle(t("profile.tabs.favorites"));
  const key = ids.length ? `flights-by-id:${[...ids].sort().join(",")}` : null;
  const { data, error, loading, refetch } = useFetch(key, (signal) => getFlightsByIds(ids, { signal }), { ttl: 30_000 });

  if (status === "loading") return <Skeleton rows={3} />;
  if (!ids.length) {
    return (
      <StateMessage
        kind="empty"
        icon="star"
        title={t("favorites.emptyTitle")}
        text={t("favorites.emptyText")}
        action={
          <Link to="/flights" className="btn btn--primary">
            {t("home.signs.departures")}
          </Link>
        }
      />
    );
  }
  if (loading) return <Skeleton rows={Math.min(ids.length, 5)} />;
  if (error && !data) return <StateMessage kind="error" text={errorText(error, t)} action={<button type="button" className="btn btn--primary" onClick={refetch}>{t("common.retry")}</button>} />;
  // only flights that are still saved (a removed star disappears at once)
  const shown = (data ?? []).filter((flight) => ids.includes(flight.id));
  return (
    <ul className="frows">
      {shown.map((flight) => (
        <FlightRow key={flight.id} flight={flight} />
      ))}
    </ul>
  );
}
