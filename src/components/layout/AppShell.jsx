import { Suspense, useEffect } from "react";
import { useSelector } from "react-redux";
import { NavLink, Outlet, useLocation } from "react-router";
import { useAuth } from "../../hooks/useAuth.js";
import { useFlightWatcher } from "../../hooks/useFlightWatcher.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import Icon from "../ui/Icon.jsx";
import StateMessage from "../ui/StateMessage.jsx";
import Toasts from "../ui/Toasts.jsx";
import ConnectionBar from "./ConnectionBar.jsx";
import Seasonal from "./Seasonal.jsx";
import TopBar from "./TopBar.jsx";

// Main navigation: a vertical rail on wide screens, a bottom tab bar on phones.
const NAV = [
  { to: "/flights", icon: "departures", key: "nav.flights" },
  { to: "/trips", icon: "trips", key: "nav.trips" },
  { to: "/radar", icon: "radar", key: "nav.radar" },
  { to: "/dashboard", icon: "dashboard", key: "nav.dashboard" },
  { to: "/profile", icon: "user", key: "nav.profile" },
];
const RAIL_EXTRA = [
  { to: "/calendar", icon: "calendar", key: "nav.calendar" },
  { to: "/about", icon: "info", key: "nav.about" },
  { to: "/settings", icon: "settings", key: "nav.settings" },
];

export default function AppShell() {
  const { t, language } = useTranslation();
  const theme = useSelector((state) => state.settings.theme);
  const { pathname } = useLocation();
  const { user } = useAuth();
  useFlightWatcher(user);

  // theme + language on <html> (CSS variables and screen readers use them)
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = language;
    const color = getComputedStyle(document.documentElement).getPropertyValue("--rail").trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color || "#16212b");
  }, [theme, language]);

  // new page → scroll to top and move focus to the content (keyboard & screen reader users)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        {t("nav.skip")}
      </a>
      <nav className="rail" aria-label={t("nav.main")}>
        <NavLink to="/" className="rail__logo" aria-label="SkyWay ALA" end>
          <span className="rail__logo-mark">ALA</span>
        </NavLink>
        <ul className="rail__list">
          {[...NAV, ...RAIL_EXTRA].map((item, i) => (
            <li key={item.to} className={i === NAV.length ? "rail__sep" : ""}>
              <NavLink to={item.to} className="rail__link">
                <Icon name={item.icon} />
                <span>{t(item.key)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="shell__body">
        <TopBar />
        <ConnectionBar />
        <main id="main" className="shell__main" tabIndex={-1}>
          <Suspense fallback={<StateMessage kind="loading" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <nav className="tabbar" aria-label={t("nav.main")}>
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} className="tabbar__link">
            <Icon name={item.icon} />
            <span>{t(item.key)}</span>
          </NavLink>
        ))}
      </nav>
      <Toasts />
      <Seasonal theme={theme} />
    </div>
  );
}
