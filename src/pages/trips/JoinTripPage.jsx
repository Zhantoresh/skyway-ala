import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router";
import StateMessage from "../../components/ui/StateMessage.jsx";
import { errorText } from "../../components/ui/errorText.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { getInvite, joinTrip } from "../../services/firebase/trips.js";

// /join/:code — opened from an invite link; shows the trip name and the role, then joins.
export default function JoinTripPage() {
  const { code } = useParams();
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState(null);
  const [joining, setJoining] = useState(false);
  useDocumentTitle(t("join.title"));

  useEffect(() => {
    let active = true;
    getInvite(code).then(
      (result) => active && setInvite(result),
      (err) => active && setError(err),
    );
    return () => {
      active = false;
    };
  }, [code]);

  const alreadyMember = useSelector((state) => Boolean(invite && state.trips.items.some((trip) => trip.id === invite.tripId)));

  async function join() {
    if (alreadyMember) {
      navigate(`/trips/${invite.tripId}`, { replace: true });
      return;
    }
    setJoining(true);
    try {
      const tripId = await joinTrip(code, user);
      navigate(`/trips/${tripId}`, { replace: true });
    } catch (err) {
      setError(err);
      setJoining(false);
    }
  }

  if (error) return <StateMessage kind="notFound" title={t("join.invalid")} text={errorText(error, t)} action={<Link to="/trips" className="btn btn--primary">{t("trips.title")}</Link>} />;
  if (!invite) return <StateMessage kind="loading" />;
  return (
    <div className="join panel">
      <h1>{t("join.title")}</h1>
      <p>{t("join.text", { trip: invite.tripTitle, role: t(`roles.${invite.role}`) })}</p>
      <p className="muted">{t(`roles.${invite.role}Hint`)}</p>
      <div className="form__actions">
        <button type="button" className="btn btn--sign" onClick={join} disabled={joining}>
          {joining ? t("common.saving") : t("join.accept")}
        </button>
        <Link to="/trips" className="btn btn--ghost">
          {t("common.cancel")}
        </Link>
      </div>
    </div>
  );
}
