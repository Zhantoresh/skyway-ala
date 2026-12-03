import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router";
import CalendarButtons from "../../components/flights/CalendarButtons.jsx";
import QrCode from "../../components/flights/QrCode.jsx";
import ShareFlight from "../../components/flights/ShareFlight.jsx";
import Icon from "../../components/ui/Icon.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Price from "../../components/ui/Price.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import StateMessage from "../../components/ui/StateMessage.jsx";
import StatusBadge from "../../components/flights/StatusBadge.jsx";
import { cityName, formatFullDate, formatTime } from "../../i18n/format.js";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.js";
import { useNow } from "../../hooks/useNow.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { statusAt } from "../../services/api/data/schedule.js";
import { useFlight } from "../../hooks/useFlights.js";
import { boardingGroup, checkInState } from "../../services/booking.js";
import { flightEvent } from "../../services/calendar.js";
import { cancelBooking, checkIn, selectBookingById, selectBookingsStatus } from "../../store/bookingsSlice.js";

export default function BoardingPassPage() {
  const { bookingId } = useParams();
  const { t, language } = useTranslation();
  const dispatch = useDispatch();
  const booking = useSelector(selectBookingById(bookingId));
  const status = useSelector(selectBookingsStatus);
  const now = useNow(30_000);
  const { data: flightData } = useFlight(booking?.flightId ?? null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(t("pass.title"));

  if (status === "loading" || status === "idle") return <Skeleton rows={2} height={180} />;
  if (!booking) {
    return (
      <StateMessage
        kind="notFound"
        text={t("pass.notFound")}
        action={
          <Link to="/profile/bookings" className="btn btn--primary">
            {t("profile.tabs.bookings")}
          </Link>
        }
      />
    );
  }

  // the flight comes from the schedule (deterministic by id) — status, gate and times
  const flight = flightData;
  const flightStatus = flight ? statusAt(flight, now) : "scheduled";
  const city = flight ? cityName(flight.destination, language) : booking.destination;
  const checkInNow = checkInState(booking, now);
  const cancelled = booking.status === "cancelled";
  const canCancel = !cancelled && new Date(booking.departure).getTime() - now > 3 * 3600_000;

  async function run(action) {
    setBusy(true);
    try {
      await dispatch(action).unwrap();
    } catch {
      // toast shown by the listener
    } finally {
      setBusy(false);
      setConfirmCancel(false);
    }
  }

  return (
    <article className="boarding">
      <Link to="/profile/bookings" className="link-button back-link">
        <Icon name="chevronLeft" size={18} /> {t("profile.tabs.bookings")}
      </Link>

      <div className={`bpass ${cancelled ? "is-cancelled" : ""}`}>
        <div className="bpass__main">
          <div className="bpass__top">
            <span className="bpass__brand">SkyWay ALA</span>
            {cancelled ? <span className="status status--stop">{t("bookings.cancelledLabel")}</span> : <StatusBadge status={flightStatus} delayMin={flight?.delayMin} />}
          </div>
          <h1 className="bpass__route">
            ALA <Icon name="departures" size={28} /> {booking.destination}
          </h1>
          <p className="bpass__cities">
            {t("common.almaty")} → {city}
          </p>
          <dl className="bpass__grid">
            <div>
              <dt>{t("pass.passenger")}</dt>
              <dd>{booking.passenger}</dd>
            </div>
            <div>
              <dt>{t("flight.flight")}</dt>
              <dd>{booking.flightNumber}</dd>
            </div>
            <div>
              <dt>{t("flight.date")}</dt>
              <dd>{formatFullDate(booking.departure, language)}</dd>
            </div>
            <div>
              <dt>{t("pass.boardingTime")}</dt>
              <dd>{formatTime(new Date(new Date(booking.departure).getTime() - 40 * 60_000).toISOString(), language)}</dd>
            </div>
            <div>
              <dt>{t("flight.departure")}</dt>
              <dd>{formatTime(booking.departure, language)}</dd>
            </div>
            <div>
              <dt>{t("flight.gate")}</dt>
              <dd>{flight?.gate ?? "—"}</dd>
            </div>
          </dl>
        </div>
        <div className="bpass__stub">
          <div>
            <span className="bpass__label">{t("booking.seat")}</span>
            <span className="bpass__seat">{booking.seat}</span>
            <span className="muted small">{t(`cabin.${booking.cabin}`)}</span>
          </div>
          <div>
            <span className="bpass__label">{t("pass.group")}</span>
            <span className="bpass__group">{boardingGroup(booking.seat)}</span>
          </div>
          {booking.checkedIn ? <QrCode text={`SKYWAY|${booking.id}|${booking.flightNumber}|${booking.seat}|${booking.passenger}`} /> : <p className="bpass__noqr">{t("pass.qrAfterCheckIn")}</p>}
        </div>
      </div>

      <div className="details__actions">
        {checkInNow === "open" && (
          <button type="button" className="btn btn--sign btn--large" disabled={busy} onClick={() => run(checkIn({ booking }))}>
            <Icon name="check" size={20} /> {t("pass.checkIn")}
          </button>
        )}
        {checkInNow !== "open" && !cancelled && <p className={`checkin-tag is-${checkInNow}`}>{t(`checkin.${checkInNow}Long`)}</p>}
        {flight && !cancelled && <ShareFlight flight={flight} seat={booking.seat} />}
        {flight && !cancelled && <CalendarButtons event={flightEvent(flight, city, booking.seat)} />}
        {canCancel && (
          <button type="button" className="btn btn--ghost btn--danger" onClick={() => setConfirmCancel(true)}>
            <Icon name="trash" size={18} /> {t("pass.cancel")}
          </button>
        )}
        {!cancelled && !canCancel && <p className="muted small">{t("pass.cancelClosed")}</p>}
      </div>

      <section className="panel">
        <dl className="facts">
          <div>
            <dt>{t("booking.total")}</dt>
            <dd>
              <Price amount={booking.price} showOriginal />
            </dd>
          </div>
          <div>
            <dt>{t("pass.trip")}</dt>
            <dd>{booking.tripId ? <Link to={`/trips/${booking.tripId}`}>{t("pass.openTrip")}</Link> : t("pass.noTrip")}</dd>
          </div>
          <div>
            <dt>{t("pass.bookingId")}</dt>
            <dd className="mono">{booking.id.slice(0, 8).toUpperCase()}</dd>
          </div>
          {flight && (
            <div>
              <dt>{t("flight.title")}</dt>
              <dd>
                <Link to={`/flights/${flight.id}`}>{t("pass.flightDetails")}</Link>
              </dd>
            </div>
          )}
        </dl>
      </section>

      <Modal
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title={t("pass.cancelTitle")}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmCancel(false)}>
              {t("common.cancel")}
            </button>
            <button type="button" className="btn btn--danger-solid" disabled={busy} onClick={() => run(cancelBooking({ booking }))}>
              {t("pass.cancel")}
            </button>
          </>
        }
      >
        <p>{t("pass.cancelText", { flight: booking.flightNumber, seat: booking.seat })}</p>
      </Modal>
    </article>
  );
}
