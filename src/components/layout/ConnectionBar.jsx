import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAppUpdate } from "../../hooks/useAppUpdate.js";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import Icon from "../ui/Icon.jsx";

// Online / offline indicator + "back online" message + "new version" banner.
export default function ConnectionBar() {
  const online = useOnlineStatus();
  const { t } = useTranslation();
  const { updateAvailable, applyUpdate } = useAppUpdate();
  const [wasOffline, setWasOffline] = useState(false);
  const [showBack, setShowBack] = useState(false);

  if (!online && !wasOffline) setWasOffline(true);
  if (online && wasOffline) {
    setWasOffline(false);
    setShowBack(true);
  }
  useEffect(() => {
    if (!showBack) return undefined;
    const timer = setTimeout(() => setShowBack(false), 4000);
    return () => clearTimeout(timer);
  }, [showBack]);

  return (
    <>
      {!online && (
        <div className="conn conn--offline" role="status">
          <Icon name="offline" size={18} />
          <span>{t("offline.bar")}</span>
          <Link to="/offline">{t("offline.whatWorks")}</Link>
        </div>
      )}
      {online && showBack && (
        <div className="conn conn--online" role="status">
          <Icon name="check" size={18} />
          <span>{t("offline.back")}</span>
        </div>
      )}
      {updateAvailable && (
        <div className="conn conn--update" role="status">
          <span>{t("update.ready")}</span>
          <button type="button" className="btn btn--sign btn--small" onClick={applyUpdate}>
            {t("update.apply")}
          </button>
        </div>
      )}
    </>
  );
}
