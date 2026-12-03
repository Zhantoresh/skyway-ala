import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate, useParams } from "react-router";
import Field from "../../components/ui/Field.jsx";
import Icon from "../../components/ui/Icon.jsx";
import StateMessage from "../../components/ui/StateMessage.jsx";
import { cityName } from "../../i18n/format.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.js";
import { useTrip } from "../../hooks/useTrips.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { addDays, almatyDate } from "../../services/api/data/schedule.js";
import { DESTINATIONS } from "../../services/api/data/places.js";
import { TRIP_STATUSES, validateTrip } from "../../services/schemas/trip.js";
import { createTrip, updateTrip } from "../../store/tripsSlice.js";

// Create (/trips/new) and edit (/trips/:tripId/edit) use the same form.
export default function TripFormPage() {
  const { tripId } = useParams();
  const { t } = useTranslation();
  const { trip, loading, notFound, can } = useTrip(tripId);
  useDocumentTitle(tripId ? t("trips.editTitle") : t("trips.newTitle"));

  if (!tripId) return <TripForm />;
  if (loading) return <StateMessage kind="loading" />;
  if (notFound) return <StateMessage kind="notFound" text={t("trips.notFound")} action={<Link to="/trips" className="btn btn--primary">{t("trips.title")}</Link>} />;
  if (!can.edit) return <StateMessage kind="error" title={t("trips.onlyOrganizer")} action={<Link to={`/trips/${tripId}`} className="btn btn--primary">{t("common.back")}</Link>} />;
  return <TripForm trip={trip} />;
}

function TripForm({ trip }) {
  const { t, language } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const today = almatyDate();
  const [values, setValues] = useState(() => ({
    title: trip?.title ?? "",
    destination: trip?.destination ?? "",
    startDate: trip?.startDate ?? addDays(today, 7),
    endDate: trip?.endDate ?? addDays(today, 11),
    budget: trip?.budget ? String(trip.budget) : "",
    note: trip?.note ?? "",
    status: trip?.status ?? "planning",
  }));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const errors = validateTrip(values);
  const show = (field) => (submitted ? errors[field] : null);
  const change = (field) => (event) => setValues((prev) => ({ ...prev, [field]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    setSaveError(null);
    try {
      if (trip) {
        await dispatch(updateTrip({ tripId: trip.id, values })).unwrap();
        navigate(`/trips/${trip.id}`);
      } else {
        const id = await dispatch(createTrip({ user, values })).unwrap();
        navigate(`/trips/${id}`, { replace: true });
      }
    } catch (err) {
      setSaveError(err.message ?? "error");
      setSaving(false);
    }
  }

  const destinations = Object.entries(DESTINATIONS)
    .map(([iata, place]) => ({ iata, label: cityName(place, language) }))
    .sort((a, b) => a.label.localeCompare(b.label, language));

  return (
    <div className="trip-form">
      <Link to={trip ? `/trips/${trip.id}` : "/trips"} className="link-button back-link">
        <Icon name="chevronLeft" size={18} /> {t("common.back")}
      </Link>
      <header className="page-head">
        <h1>{trip ? t("trips.editTitle") : t("trips.newTitle")}</h1>
      </header>
      <form className="form panel" onSubmit={submit} noValidate>
        <Field label={t("trips.fields.title")} error={show("title")} hint={t("trips.fields.titleHint")}>
          {(props) => <input {...props} className="input" value={values.title} onChange={change("title")} maxLength={80} />}
        </Field>
        <Field label={t("trips.fields.destination")}>
          {(props) => (
            <select {...props} className="input" value={values.destination} onChange={change("destination")}>
              <option value="">{t("trips.fields.anyDestination")}</option>
              {destinations.map((item) => (
                <option key={item.iata} value={item.iata}>
                  {item.label} ({item.iata})
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className="form__row">
          <Field label={t("trips.fields.startDate")} error={show("startDate")}>
            {(props) => <input {...props} className="input" type="date" value={values.startDate} onChange={change("startDate")} />}
          </Field>
          <Field label={t("trips.fields.endDate")} error={show("endDate")}>
            {(props) => <input {...props} className="input" type="date" value={values.endDate} min={values.startDate} onChange={change("endDate")} />}
          </Field>
        </div>
        <div className="form__row">
          <Field label={t("trips.fields.budget")} error={show("budget")} hint={t("trips.fields.budgetHint")}>
            {(props) => <input {...props} className="input" type="number" min="0" step="1000" inputMode="numeric" value={values.budget} onChange={change("budget")} />}
          </Field>
          <Field label={t("trips.fields.status")}>
            {(props) => (
              <select {...props} className="input" value={values.status} onChange={change("status")}>
                {TRIP_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t(`tripStatus.${status}`)}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <Field label={t("trips.fields.note")} error={show("note")} hint={t("trips.fields.noteHint", { count: 500 - values.note.length })}>
          {(props) => <textarea {...props} className="input" rows={4} value={values.note} onChange={change("note")} />}
        </Field>
        {submitted && Object.keys(errors).length > 0 && (
          <p className="form__error" role="alert">
            {t("validation.fixErrors")}
          </p>
        )}
        {saveError && (
          <p className="form__error" role="alert">
            {t("errors.saveFailed")}
          </p>
        )}
        <div className="form__actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? t("common.saving") : trip ? t("common.save") : t("trips.create")}
          </button>
          <Link to={trip ? `/trips/${trip.id}` : "/trips"} className="btn btn--ghost">
            {t("common.cancel")}
          </Link>
        </div>
      </form>
    </div>
  );
}
