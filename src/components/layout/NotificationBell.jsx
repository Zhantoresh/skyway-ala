import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import { formatDateTime } from "../../i18n/format.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import {
  allNotificationsRead,
  notificationRead,
  notificationsCleared,
  selectNotifications,
  selectUnreadCount,
} from "../../store/notificationsSlice.js";
import Icon from "../ui/Icon.jsx";

const TYPE_ICON = { booking: "ticket", status: "departures", gate: "pin", trip: "trips", proposal: "edit", system: "info" };

export default function NotificationBell() {
  const { t, language } = useTranslation();
  const items = useSelector(selectNotifications);
  const unread = useSelector(selectUnreadCount);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !ref.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  function openItem(item) {
    dispatch(notificationRead(item.id));
    setOpen(false);
    if (item.link) navigate(item.link);
  }

  return (
    <div className="bell" ref={ref}>
      <button
        type="button"
        className="btn btn--ghost btn--icon bell__button"
        aria-expanded={open}
        aria-label={t("notifications.title") + (unread ? ` (${unread})` : "")}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="bell" />
        {unread > 0 && <span className="bell__count">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="bell__panel" role="dialog" aria-label={t("notifications.title")}>
          <header className="bell__head">
            <strong>{t("notifications.title")}</strong>
            {items.length > 0 && (
              <span className="bell__actions">
                <button type="button" className="link-button" onClick={() => dispatch(allNotificationsRead())}>
                  {t("notifications.readAll")}
                </button>
                <button type="button" className="link-button" onClick={() => dispatch(notificationsCleared())}>
                  {t("notifications.clear")}
                </button>
              </span>
            )}
          </header>
          {items.length === 0 ? (
            <p className="bell__empty">{t("notifications.empty")}</p>
          ) : (
            <ul className="bell__list">
              {items.map((item) => (
                <li key={item.id}>
                  <button type="button" className={`bell__item ${item.read ? "" : "is-unread"}`} onClick={() => openItem(item)}>
                    <Icon name={TYPE_ICON[item.type] ?? "info"} size={18} />
                    <span>
                      <span className="bell__text">{t(item.key, item.params)}</span>
                      <time className="bell__time">{formatDateTime(item.createdAt, language)}</time>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
