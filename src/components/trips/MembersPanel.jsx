import { useState } from "react";
import { useTranslation } from "../../hooks/useTranslation.js";
import { useAuth } from "../../hooks/useAuth.js";
import { changeMemberRole, createInvite, removeMember } from "../../services/firebase/trips.js";
import { shareUrl } from "../../services/links.js";
import Icon from "../ui/Icon.jsx";

// Members with roles + invite links. Only the organizer manages people.
export default function MembersPanel({ trip, canManage }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [role, setRole] = useState("companion");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  async function run(action) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const invite = () =>
    run(async () => {
      const code = await createInvite(trip, role, user);
      setLink(shareUrl(`/join/${code}`));
      setCopied(false);
    });

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const members = Object.entries(trip.members ?? {}).sort(([, a], [, b]) => (a.role === "organizer" ? -1 : b.role === "organizer" ? 1 : 0));

  return (
    <section className="panel" aria-labelledby="members-title">
      <h2 id="members-title" className="panel__title">
        {t("members.title")}
      </h2>
      <ul className="members">
        {members.map(([uid, member]) => (
          <li key={uid} className="member">
            <span className="avatar">{member.name?.slice(0, 1).toUpperCase()}</span>
            <span className="member__name">
              {member.name}
              {uid === user.uid && <span className="muted"> ({t("members.you")})</span>}
            </span>
            {canManage && member.role !== "organizer" ? (
              <span className="member__tools">
                <select
                  className="input input--small"
                  value={member.role}
                  aria-label={t("members.role")}
                  disabled={busy}
                  onChange={(e) => run(() => changeMemberRole(trip.id, uid, member, e.target.value))}
                >
                  <option value="companion">{t("roles.companion")}</option>
                  <option value="viewer">{t("roles.viewer")}</option>
                </select>
                <button type="button" className="btn btn--ghost btn--icon" aria-label={t("members.remove", { name: member.name })} disabled={busy} onClick={() => run(() => removeMember(trip, uid))}>
                  <Icon name="close" size={18} />
                </button>
              </span>
            ) : (
              <span className={`role role--${member.role}`}>{t(`roles.${member.role}`)}</span>
            )}
          </li>
        ))}
      </ul>

      {canManage && (
        <div className="invite">
          <h3>{t("members.invite")}</h3>
          <div className="invite__row">
            <select className="input" value={role} onChange={(e) => setRole(e.target.value)} aria-label={t("members.role")}>
              <option value="companion">{t("roles.companion")}</option>
              <option value="viewer">{t("roles.viewer")}</option>
            </select>
            <button type="button" className="btn btn--primary" disabled={busy} onClick={invite}>
              <Icon name="link" size={18} /> {t("members.createLink")}
            </button>
          </div>
          <p className="muted small">{t(`roles.${role}Hint`)}</p>
          {link && (
            <div className="invite__link">
              <input className="input" readOnly value={link} onFocus={(e) => e.target.select()} aria-label={t("members.inviteLink")} />
              <button type="button" className="btn btn--ghost" onClick={copy}>
                {copied ? t("share.copied") : t("share.copy")}
              </button>
            </div>
          )}
        </div>
      )}
      {error && <p className="field__error">{t("errors.saveFailed")}</p>}
    </section>
  );
}
