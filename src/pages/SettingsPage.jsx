import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Icon from "../components/ui/Icon.jsx";
import { LANGUAGES } from "../i18n/index.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useInstallApp } from "../hooks/useInstallApp.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { cacheSize, invalidate } from "../services/cache.js";
import { browserNotificationsSupported, requestNotificationPermission, showBrowserNotification } from "../services/notify.js";
import { emailEnabled } from "../services/live/email.js";
import { CURRENCIES, THEMES, browserNotificationsChanged, currencyChanged, languageChanged, slowNetworkToggled, themeChanged } from "../store/settingsSlice.js";
import { toastAdded } from "../store/toastsSlice.js";

export default function SettingsPage() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const settings = useSelector((state) => state.settings);
  const { canInstall, installed, ios, install } = useInstallApp();
  const [cached, setCached] = useState(cacheSize);
  const [permission, setPermission] = useState(() => (browserNotificationsSupported() ? Notification.permission : "unsupported"));
  useDocumentTitle(t("nav.settings"));

  async function toggleNotifications(event) {
    if (!event.target.checked) {
      dispatch(browserNotificationsChanged(false));
      return;
    }
    const result = await requestNotificationPermission();
    setPermission(result);
    dispatch(browserNotificationsChanged(result === "granted"));
    if (result === "granted") showBrowserNotification("SkyWay ALA", t("settings.notificationsOn"));
  }

  function clearCache() {
    invalidate("");
    setCached(0);
    dispatch(toastAdded({ kind: "success", key: "settings.cacheCleared" }));
  }

  return (
    <div className="settings">
      <header className="page-head">
        <h1>{t("settings.title")}</h1>
      </header>

      <section className="panel settings__group">
        <h2 className="panel__title">{t("settings.language")}</h2>
        <div className="segmented segmented--wide">
          {LANGUAGES.map((language) => (
            <button key={language.code} type="button" lang={language.code} className={settings.language === language.code ? "is-on" : ""} onClick={() => dispatch(languageChanged(language.code))}>
              {language.label}
            </button>
          ))}
        </div>
      </section>

      <section className="panel settings__group">
        <h2 className="panel__title">{t("settings.theme")}</h2>
        <div className="themes">
          {THEMES.map((theme) => (
            <button key={theme} type="button" className={`theme-card theme-card--${theme} ${settings.theme === theme ? "is-on" : ""}`} aria-pressed={settings.theme === theme} onClick={() => dispatch(themeChanged(theme))}>
              <span className="theme-card__preview" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className="theme-card__name">{t(`themes.${theme}`)}</span>
              <span className="muted small">{t(`themes.${theme}Hint`)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel settings__group">
        <h2 className="panel__title">{t("settings.currency")}</h2>
        <div className="segmented">
          {CURRENCIES.map((currency) => (
            <button key={currency} type="button" className={settings.currency === currency ? "is-on" : ""} onClick={() => dispatch(currencyChanged(currency))}>
              {currency.toUpperCase()}
            </button>
          ))}
        </div>
        <p className="muted small">{t("settings.currencyHint")}</p>
      </section>

      <section className="panel settings__group">
        <h2 className="panel__title">{t("settings.notifications")}</h2>
        <label className="switch">
          <input type="checkbox" checked={settings.browserNotifications && permission === "granted"} disabled={permission === "unsupported" || permission === "denied"} onChange={toggleNotifications} />
          <span>{t("settings.browserNotifications")}</span>
        </label>
        <p className="muted small">{permission === "denied" ? t("settings.notificationsDenied") : permission === "unsupported" ? t("settings.notificationsUnsupported") : t("settings.notificationsHint")}</p>
        <p className="muted small">{emailEnabled ? t("settings.emailOn") : t("settings.emailOff")}</p>
      </section>

      <section className="panel settings__group">
        <h2 className="panel__title">{t("settings.app")}</h2>
        {installed ? (
          <p>{t("settings.installed")}</p>
        ) : canInstall ? (
          <button type="button" className="btn btn--primary" onClick={install}>
            <Icon name="install" size={18} /> {t("settings.install")}
          </button>
        ) : (
          <p className="muted small">{ios ? t("settings.installIos") : t("settings.installHint")}</p>
        )}
        <div className="settings__row">
          <span>{t("settings.cache", { count: cached })}</span>
          <button type="button" className="btn btn--ghost btn--small" onClick={clearCache}>
            {t("settings.clearCache")}
          </button>
        </div>
      </section>

      <section className="panel settings__group">
        <h2 className="panel__title">{t("settings.demo")}</h2>
        <label className="switch">
          <input type="checkbox" checked={settings.slowNetwork} onChange={() => dispatch(slowNetworkToggled())} />
          <span>{t("settings.slowNetwork")}</span>
        </label>
        <p className="muted small">{t("settings.slowNetworkHint")}</p>
      </section>
    </div>
  );
}
