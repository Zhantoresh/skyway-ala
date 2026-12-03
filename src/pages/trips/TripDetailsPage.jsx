import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate, useParams } from "react-router";
import CalendarButtons from "../../components/flights/CalendarButtons.jsx";
import MembersPanel from "../../components/trips/MembersPanel.jsx";
import ProposalsPanel from "../../components/trips/ProposalsPanel.jsx";
import Icon from "../../components/ui/Icon.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Price from "../../components/ui/Price.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import StateMessage from "../../components/ui/StateMessage.jsx";
import { cityName, formatDateTime, formatIsoDate } from "../../i18n/format.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.js";
import { useTrip } from "../../hooks/useTrips.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { DESTINATIONS } from "../../services/api/data/places.js";
import { removeMember } from "../../services/firebase/trips.js";
import { tripEvent } from "../../services/calendar.js";
import { deleteTrip } from "../../store/tripsSlice.js";

export default function TripDetailsPage() {
  const { tripId } = useParams();
  const { t, language } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { trip, loading, notFound, role, can, proposals } = useTrip(tripId);
  const [confirm, setConfirm] = useState(null); // "delete" | "leave"
  const [busy, setBusy] = useState(false);
  useDocumentTitle(trip?.title ?? t("trips.title"));

  if (loading) return <Skeleton rows={3} height={120} />;
  if (notFound) {
    return (
      <StateMessage
        kind="notFound"
        text={t("trips.notFound")}
        action={
          <Link to="/trips" className="btn btn--primary">
            {t("trips.title")}
          </Link>
        }
      />
    );
  }

  const destination = trip.destination ? { iata: trip.destination, ...DESTINATIONS[trip.destination] } : null;
  const left = trip.budget - trip.spent;
  const percent = trip.budget ? Math.min(100, Math.round((trip.spent / trip.budget) * 100)) : 0;
  const findFlights = `/flights?${new URLSearchParams({ ...(destination && { q: destination.iata }), date: trip.startDate })}`;

  async function confirmAction() {
    setBusy(true);
    try {
      if (confirm === "delete") await dispatch(deleteTrip({ tripId: trip.id })).unwrap();
      else await removeMember(trip, user.uid);
      navigate("/trips", { replace: true });
    } catch {
      setBusy(false);
      setConfirm(null);
    }
  }

  return (
    <article className="trip-details">
      <Link to="/trips" className="link-button back-link">
        <Icon name="chevronLeft" size={18} /> {t("trips.title")}
      </Link>

      <header className="trip-head">
        <div className="trip-head__dates">
          <span>{formatIsoDate(trip.startDate, language, true)}</span>
          <span aria-hidden="true">—</span>
          <span>{formatIsoDate(trip.endDate, language, true)}</span>
        </div>
        <h1>{trip.title}</h1>
        <p className="trip-head__meta">
          {destination ? `${cityName(destination, language)} (${destination.iata})` : t("trips.noDestination")}
          <span className={`role role--${role}`}>{t(`roles.${role}`)}</span>
          <span className={`status status--${trip.status === "cancelled" ? "stop" : trip.status === "booked" ? "go" : "info"}`}>{t(`tripStatus.${trip.status}`)}</span>
        </p>
        {trip.note && <p className="trip-head__note">{trip.note}</p>}
        <div className="details__actions">
          {can.book && (
            <Link to={findFlights} className="btn btn--sign">
              <Icon name="departures" size={18} /> {t("trips.findFlights")}
            </Link>
          )}
          {can.edit && (
            <Link to={`/trips/${trip.id}/edit`} className="btn btn--ghost">
              <Icon name="edit" size={18} /> {t("common.edit")}
            </Link>
          )}
          <CalendarButtons event={tripEvent(trip)} />
          {can.edit ? (
            <button type="button" className="btn btn--ghost btn--danger" onClick={() => setConfirm("delete")}>
              <Icon name="trash" size={18} /> {t("common.delete")}
            </button>
          ) : (
            <button type="button" className="btn btn--ghost btn--danger" onClick={() => setConfirm("leave")}>
              <Icon name="logout" size={18} /> {t("trips.leave")}
            </button>
          )}
        </div>
      </header>

      <div className="trip-grid">
        <section className="panel" aria-labelledby="legs-title">
          <h2 id="legs-title" className="panel__title">
            {t("trips.legs")}
          </h2>
          {trip.budget > 0 && (
            <div className="budget">
              <div className="bar bar--large" aria-hidden="true">
                <span style={{ width: `${percent}%` }} className={left < 0 ? "is-over" : ""} />
              </div>
              <p>
                {t("trips.spent")} <Price amount={trip.spent} /> / <Price amount={trip.budget} />{" "}
                <span className={left < 0 ? "text-stop" : "muted"}>
                  ({left < 0 ? t("trips.over") : t("trips.left")} <Price amount={Math.abs(left)} />)
                </span>
              </p>
            </div>
          )}
          {trip.legs?.length ? (
            <ul className="legs">
              {trip.legs.map((leg) => (
                <li key={leg.bookingId} className="leg">
                  <Link to={`/flights/${leg.flightId}`} className="leg__link">
                    <span className="leg__route">ALA → {leg.destination}</span>
                    <span>{leg.flightNumber}</span>
                    <span className="muted">{formatDateTime(leg.departure, language)}</span>
                    <span>
                      {leg.passenger}, {t("booking.seat")} {leg.seat}
                    </span>
                    <Price amount={leg.price} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{can.book ? t("trips.noLegsCanBook") : t("trips.noLegs")}</p>
          )}
        </section>

        <MembersPanel trip={trip} canManage={can.invite} />
        <ProposalsPanel trip={trip} proposals={proposals} canPropose={can.propose} canResolve={can.edit} />
      </div>

      <Modal
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm === "delete" ? t("trips.deleteTitle") : t("trips.leaveTitle")}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirm(null)}>
              {t("common.cancel")}
            </button>
            <button type="button" className="btn btn--danger-solid" onClick={confirmAction} disabled={busy}>
              {confirm === "delete" ? t("common.delete") : t("trips.leave")}
            </button>
          </>
        }
      >
        <p>{confirm === "delete" ? t("trips.deleteText", { title: trip.title }) : t("trips.leaveText", { title: trip.title })}</p>
      </Modal>
    </article>
  );
}
