import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import SeatMap from "../components/flights/SeatMap.jsx";
import Field from "../components/ui/Field.jsx";
import Icon from "../components/ui/Icon.jsx";
import Price from "../components/ui/Price.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import StateMessage from "../components/ui/StateMessage.jsx";
import { errorText } from "../components/ui/errorText.js";
import { cityName, formatDateTime } from "../i18n/format.js";
import { useBooking } from "../hooks/useBooking.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useFlight } from "../hooks/useFlights.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { SEAT_EXTRAS } from "../services/booking.js";

export default function BookingPage() {
  const { flightId } = useParams();
  const { t } = useTranslation();
  const { data: flight, error, loading, refetch } = useFlight(flightId);
  useDocumentTitle(t("booking.title"));

  if (loading) return <Skeleton rows={3} height={140} />;
  if (error && !flight) {
    return (
      <StateMessage
        kind={error.status === 404 ? "notFound" : "error"}
        text={errorText(error, t)}
        action={
          error.status === 404 ? (
            <Link className="btn btn--primary" to="/flights">
              {t("flight.toList")}
            </Link>
          ) : (
            <button type="button" className="btn btn--primary" onClick={refetch}>
              {t("common.retry")}
            </button>
          )
        }
      />
    );
  }
  return <BookingForm flight={flight} />;
}

function BookingForm({ flight }) {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const booking = useBooking(flight);
  const [touched, setTouched] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setTouched(true);
    const bookingId = await booking.submit();
    if (bookingId) navigate(`/profile/bookings/${bookingId}`, { replace: true });
  }

  if (booking.state !== "open") {
    return (
      <StateMessage
        kind="error"
        title={t(`booking.state.${booking.state}`)}
        action={
          <Link className="btn btn--primary" to={`/flights/${flight.id}`}>
            {t("common.back")}
          </Link>
        }
      />
    );
  }

  return (
    <div className="booking">
      <Link to={`/flights/${flight.id}`} className="link-button back-link">
        <Icon name="chevronLeft" size={18} /> {flight.flightNumber}
      </Link>
      <header className="page-head">
        <div>
          <h1>{t("booking.title")}</h1>
          <p className="page-head__sub">
            {flight.flightNumber}, ALA → {flight.destination.iata} {cityName(flight.destination, language)}, {formatDateTime(flight.estimatedDeparture, language)}
          </p>
        </div>
      </header>

      <div className="booking__layout">
        <section className="booking__map panel" aria-labelledby="map-title">
          <h2 id="map-title" className="panel__title">
            {t("booking.chooseSeat")}
          </h2>
          <ul className="legend">
            <li>
              <span className="seat seat--legend" /> {t("booking.free")}
            </li>
            <li>
              <span className="seat seat--legend is-extra" /> {t("booking.extraLegend")}
            </li>
            <li>
              <span className="seat seat--legend is-taken" /> {t("booking.taken")}
            </li>
            <li>
              <span className="seat seat--legend is-selected" /> {t("booking.yourSeat")}
            </li>
          </ul>
          <p className="muted">{t("booking.freeSeats", { count: booking.freeSeats })}</p>
          {booking.seatsError && <p className="field__error">{errorText(booking.seatsError, t)}</p>}
          <SeatMap rows={booking.seatMap.rows} taken={booking.taken} selectedId={booking.seat?.id} onSelect={booking.selectSeat} />
        </section>

        <form className="booking__summary ticket" onSubmit={submit} noValidate>
          <h2 className="ticket__title">{t("booking.summary")}</h2>
          <div className="ticket__seat">
            <span className="ticket__label">{t("booking.seat")}</span>
            <span className="ticket__big">{booking.seat?.id ?? "—"}</span>
            {booking.seat && <span className="muted">{t(`cabin.${booking.seat.cabin}`)}</span>}
          </div>
          {touched && booking.errors.seat && <p className="field__error">{t(booking.errors.seat)}</p>}

          {booking.price && (
            <dl className="ticket__price">
              <div>
                <dt>{t("booking.fare")}</dt>
                <dd>
                  <Price amount={booking.price.base} />
                </dd>
              </div>
              {booking.price.reasons.map((reason) => (
                <div key={reason}>
                  <dt>{t(`booking.extras.${reason}`)}</dt>
                  <dd>
                    <Price amount={SEAT_EXTRAS[reason]} />
                  </dd>
                </div>
              ))}
              <div className="ticket__total">
                <dt>{t("booking.total")}</dt>
                <dd>
                  <Price amount={booking.price.total} showOriginal />
                </dd>
              </div>
            </dl>
          )}

          <Field label={t("booking.passenger")} error={touched ? booking.errors.passenger : null} hint={t("booking.passengerHint")}>
            {(props) => <input {...props} className="input" autoComplete="name" value={booking.passenger} onChange={(e) => booking.setPassenger(e.target.value)} />}
          </Field>

          <Field label={t("booking.addToTrip")} hint={booking.bookableTrips.length ? t("booking.addToTripHint") : t("booking.noTrips")}>
            {(props) => (
              <select {...props} className="input" value={booking.tripId} onChange={(e) => booking.setTripId(e.target.value)} disabled={!booking.bookableTrips.length}>
                <option value="">{t("booking.noTrip")}</option>
                {booking.bookableTrips.map((trip) => (
                  <option key={trip.id} value={trip.id}>
                    {trip.title}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <button type="submit" className="btn btn--sign btn--large btn--block" disabled={booking.submitting}>
            {booking.submitting ? t("booking.booking") : t("booking.confirm")}
          </button>
          <p className="muted small">{t("booking.rules")}</p>
        </form>
      </div>
    </div>
  );
}
