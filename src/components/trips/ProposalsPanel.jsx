import { useState } from "react";
import { formatDateTime, formatIsoDate } from "../../i18n/format.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { proposeChange, resolveProposal } from "../../services/firebase/trips.js";
import { validateTrip } from "../../services/schemas/trip.js";
import Field from "../ui/Field.jsx";

// Companions cannot edit the trip, but they can propose new dates or a note;
// the organizer accepts (the trip changes for everybody) or rejects.
export default function ProposalsPanel({ trip, proposals, canPropose, canResolve }) {
  const { t, language } = useTranslation();
  const { user } = useAuth();
  const [values, setValues] = useState({ startDate: trip.startDate, endDate: trip.endDate, message: "" });
  const [status, setStatus] = useState({ busy: false, error: null, sent: false });

  const dateErrors = validateTrip({ ...trip, startDate: values.startDate, endDate: values.endDate });
  const dateError = dateErrors.startDate || dateErrors.endDate;
  const changed = values.startDate !== trip.startDate || values.endDate !== trip.endDate;

  async function submit(event) {
    event.preventDefault();
    if (dateError || (!changed && !values.message.trim())) return;
    setStatus({ busy: true, error: null, sent: false });
    try {
      const changes = changed ? { startDate: values.startDate, endDate: values.endDate } : {};
      await proposeChange(trip.id, user, changes, values.message);
      setValues((prev) => ({ ...prev, message: "" }));
      setStatus({ busy: false, error: null, sent: true });
    } catch (err) {
      setStatus({ busy: false, error: err.message, sent: false });
    }
  }

  async function resolve(proposal, accept) {
    setStatus({ busy: true, error: null, sent: false });
    try {
      await resolveProposal(trip, proposal, accept);
      setStatus({ busy: false, error: null, sent: false });
    } catch (err) {
      setStatus({ busy: false, error: err.message, sent: false });
    }
  }

  return (
    <section className="panel" aria-labelledby="proposals-title">
      <h2 id="proposals-title" className="panel__title">
        {t("proposals.title")}
      </h2>
      {proposals.length === 0 && <p className="muted">{t("proposals.empty")}</p>}
      <ul className="proposals">
        {proposals.map((proposal) => (
          <li key={proposal.id} className={`proposal proposal--${proposal.status}`}>
            <p className="proposal__head">
              <strong>{proposal.authorName}</strong> <span className="muted small">{proposal.createdAt ? formatDateTime(proposal.createdAt, language) : ""}</span>
            </p>
            {proposal.changes?.startDate && (
              <p>
                {t("proposals.newDates", {
                  from: formatIsoDate(proposal.changes.startDate, language),
                  to: formatIsoDate(proposal.changes.endDate, language),
                })}
              </p>
            )}
            {proposal.message && <p className="proposal__message">“{proposal.message}”</p>}
            {proposal.status === "pending" && canResolve ? (
              <div className="form__actions">
                <button type="button" className="btn btn--primary btn--small" disabled={status.busy} onClick={() => resolve(proposal, true)}>
                  {t("proposals.accept")}
                </button>
                <button type="button" className="btn btn--ghost btn--small" disabled={status.busy} onClick={() => resolve(proposal, false)}>
                  {t("proposals.reject")}
                </button>
              </div>
            ) : (
              <span className={`status status--${proposal.status === "accepted" ? "go" : proposal.status === "rejected" ? "stop" : "info"}`}>
                {t(`proposals.status.${proposal.status}`)}
              </span>
            )}
          </li>
        ))}
      </ul>

      {canPropose && (
        <form className="form proposal-form" onSubmit={submit} noValidate>
          <h3>{t("proposals.suggest")}</h3>
          <div className="form__row">
            <Field label={t("trips.fields.startDate")} error={dateErrors.startDate}>
              {(props) => <input {...props} type="date" className="input" value={values.startDate} onChange={(e) => setValues((p) => ({ ...p, startDate: e.target.value }))} />}
            </Field>
            <Field label={t("trips.fields.endDate")} error={dateErrors.endDate}>
              {(props) => <input {...props} type="date" className="input" value={values.endDate} onChange={(e) => setValues((p) => ({ ...p, endDate: e.target.value }))} />}
            </Field>
          </div>
          <Field label={t("proposals.message")}>
            {(props) => <input {...props} className="input" maxLength={300} value={values.message} onChange={(e) => setValues((p) => ({ ...p, message: e.target.value }))} />}
          </Field>
          <button type="submit" className="btn btn--primary" disabled={status.busy || Boolean(dateError) || (!changed && !values.message.trim())}>
            {t("proposals.send")}
          </button>
          {status.sent && <p className="form__info">{t("proposals.sent")}</p>}
        </form>
      )}
      {status.error && <p className="field__error">{t("errors.saveFailed")}</p>}
    </section>
  );
}
