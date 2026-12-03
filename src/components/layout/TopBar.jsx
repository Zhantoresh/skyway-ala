import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, useNavigate } from "react-router";
import { LANGUAGES } from "../../i18n/index.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useTranslation } from "../../hooks/useTranslation.js";
import { languageChanged } from "../../store/settingsSlice.js";
import Icon from "../ui/Icon.jsx";
import NotificationBell from "./NotificationBell.jsx";

export default function TopBar() {
  const { t, language } = useTranslation();
  const { user, loading } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const lastSearch = useSelector((state) => state.settings.lastSearch);
  const [query, setQuery] = useState("");

  function search(event) {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/flights?q=${encodeURIComponent(q)}` : "/flights");
    setQuery("");
  }

  return (
    <header className="topbar">
      <Link to="/" className="topbar__brand">
        <span className="topbar__mark">ALA</span>
        <span className="topbar__name">SkyWay</span>
      </Link>
      <form className="topbar__search" role="search" onSubmit={search}>
        <Icon name="search" size={18} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={lastSearch ? t("search.again", { q: lastSearch }) : t("search.placeholder")}
          aria-label={t("search.label")}
        />
      </form>
      <div className="topbar__tools">
        <label className="lang-select">
          <span className="visually-hidden">{t("settings.language")}</span>
          <Icon name="globe" size={18} />
          <select value={language} onChange={(event) => dispatch(languageChanged(event.target.value))}>
            {LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.short}
              </option>
            ))}
          </select>
        </label>
        <NavLink to="/favorites" className="btn btn--ghost btn--icon topbar__saved" aria-label={t("profile.tabs.favorites")} title={t("profile.tabs.favorites")}>
          <Icon name="star" />
        </NavLink>
        <NotificationBell />
        {loading ? (
          <span className="topbar__user topbar__user--loading" aria-hidden="true" />
        ) : user ? (
          <NavLink to="/profile" className="topbar__user" title={user.email}>
            <span className="avatar" aria-hidden="true">
              {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : user.displayName.slice(0, 1).toUpperCase()}
            </span>
            <span className="topbar__user-name">{user.displayName}</span>
          </NavLink>
        ) : (
          <Link to="/login" className="btn btn--sign btn--small">
            {t("nav.login")}
          </Link>
        )}
      </div>
    </header>
  );
}
