import { useMemo, useState } from "react";
import { Link } from "react-router";
import TripCard from "../../components/trips/TripCard.jsx";
import Icon from "../../components/ui/Icon.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import StateMessage from "../../components/ui/StateMessage.jsx";
import { errorText } from "../../components/ui/errorText.js";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.js";
import { useTrips } from "../../hooks/useTrips.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { almatyDate } from "../../services/api/data/schedule.js";

const TABS = ["upcoming", "past", "all"];

export default function TripsPage() {
  const { t } = useTranslation();
  const { trips, status, error, roleIn } = useTrips();
  const [tab, setTab] = useState("upcoming");
  useDocumentTitle(t("trips.title"));

  const today = almatyDate();
  const shown = useMemo(
    () => trips.filter((trip) => (tab === "all" ? true : tab === "upcoming" ? trip.endDate >= today : trip.endDate < today)),
    [trips, tab, today],
  );

  return (
    <div className="trips-page">
      <header className="page-head">
        <div>
          <h1>{t("trips.title")}</h1>
          <p className="page-head__sub">{t("trips.subtitle")}</p>
        </div>
        <Link to="/trips/new" className="btn btn--sign">
          <Icon name="plus" size={18} /> {t("trips.new")}
        </Link>
      </header>

      <div className="tabs" role="tablist" aria-label={t("trips.title")}>
        {TABS.map((item) => (
          <button key={item} type="button" role="tab" aria-selected={tab === item} className={tab === item ? "is-on" : ""} onClick={() => setTab(item)}>
            {t(`trips.tabs.${item}`)}
          </button>
        ))}
      </div>

      {status === "loading" || status === "idle" ? (
        <Skeleton rows={3} height={110} />
      ) : status === "error" ? (
        <StateMessage kind="error" text={errorText(error, t)} />
      ) : shown.length === 0 ? (
        <StateMessage
          kind="empty"
          icon="trips"
          title={t("trips.emptyTitle")}
          text={t("trips.emptyText")}
          action={
            <Link to="/trips/new" className="btn btn--primary">
              {t("trips.new")}
            </Link>
          }
        />
      ) : (
        <ul className="trip-list">
          {shown.map((trip) => (
            <TripCard key={trip.id} trip={trip} role={roleIn(trip)} />
          ))}
        </ul>
      )}
    </div>
  );
}
