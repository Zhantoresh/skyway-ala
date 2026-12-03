import { useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../../hooks/useAuth.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { createShare } from "../../services/firebase/shares.js";
import { shareUrl } from "../../services/links.js";
import Field from "../ui/Field.jsx";
import Icon from "../ui/Icon.jsx";
import Modal from "../ui/Modal.jsx";

// "Follow my flight": creates a link that family and friends can open without an account.

export default function ShareFlight({ flight, seat = "" }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [status, setStatus] = useState("idle"); // idle | saving | error | copied

  async function create(event) {
    event.preventDefault();
    setStatus("saving");
    try {
      const token = await createShare(user, { flightId: flight.id, flightNumber: flight.flightNumber, seat, message });
      setLink(shareUrl(`/follow/${token}`));
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  async function copy() {
    try {
      if (navigator.share) await navigator.share({ title: `${flight.flightNumber} — SkyWay ALA`, url: link });
      else {
        await navigator.clipboard.writeText(link);
        setStatus("copied");
      }
    } catch {
      // share sheet closed
    }
  }

  return (
    <>
      <button type="button" className="btn btn--ghost" onClick={() => setOpen(true)}>
        <Icon name="share" size={18} /> {t("share.button")}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("share.title")}>
        {!user ? (
          <p>
            {t("share.needAccount")} <Link to="/login">{t("nav.login")}</Link>
          </p>
        ) : link ? (
          <div className="share-result">
            <p>{t("share.ready")}</p>
            <input className="input" readOnly value={link} onFocus={(event) => event.target.select()} aria-label={t("share.link")} />
            <button type="button" className="btn btn--primary" onClick={copy}>
              <Icon name="link" size={18} /> {status === "copied" ? t("share.copied") : t("share.copy")}
            </button>
          </div>
        ) : (
          <form onSubmit={create} className="form">
            <p className="muted">{t("share.explain")}</p>
            <Field label={t("share.message")} hint={t("share.messageHint")}>
              {(props) => <input {...props} className="input" maxLength={140} value={message} onChange={(e) => setMessage(e.target.value)} />}
            </Field>
            {status === "error" && <p className="field__error">{t("errors.saveFailed")}</p>}
            <button type="submit" className="btn btn--primary" disabled={status === "saving"}>
              {status === "saving" ? t("common.saving") : t("share.create")}
            </button>
          </form>
        )}
      </Modal>
    </>
  );
}
