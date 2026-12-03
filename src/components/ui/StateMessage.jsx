import { useTranslation } from "../../hooks/useTranslation.js";
import Icon from "./Icon.jsx";

// One component for every "not the normal content" state: loading, error, empty, not found, offline.
export default function StateMessage({ kind = "empty", title, text, action, icon }) {
  const { t } = useTranslation();
  const defaults = {
    loading: { icon: "clock", title: t("state.loading") },
    error: { icon: "info", title: t("state.error") },
    empty: { icon: "search", title: t("state.empty") },
    notFound: { icon: "pin", title: t("state.notFound") },
    offline: { icon: "offline", title: t("state.offline") },
    auth: { icon: "user", title: t("state.auth") },
  }[kind];
  return (
    <div className={`state state--${kind}`} role={kind === "error" ? "alert" : "status"}>
      <span className="state__icon">{kind === "loading" ? <span className="spinner" /> : <Icon name={icon ?? defaults.icon} size={28} />}</span>
      <p className="state__title">{title ?? defaults.title}</p>
      {text && <p className="state__text">{text}</p>}
      {action && <div className="state__action">{action}</div>}
    </div>
  );
}
