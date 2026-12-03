import { NavLink, Outlet, useNavigate } from "react-router";
import Icon from "../../components/ui/Icon.jsx";
import { formatLongDate } from "../../i18n/format.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useTranslation } from "../../hooks/useTranslation.js";

// Shared layout of /profile/*: account card + tabs; the tab content is the nested route.
export default function ProfileLayout() {
  const { t, language } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function logout() {
    await signOut();
    navigate("/", { replace: true });
  }

  return (
    <div className="profile">
      <header className="profile__card">
        <span className="avatar avatar--large">
          {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : user.displayName.slice(0, 1).toUpperCase()}
        </span>
        <div className="profile__who">
          <h1>{user.displayName}</h1>
          <p className="muted">{user.email}</p>
          <p className="muted small">
            {t(user.provider === "google.com" ? "profile.viaGoogle" : "profile.viaEmail")}
            {user.createdAt ? `, ${t("profile.since", { date: formatLongDate(user.createdAt, language) })}` : ""}
          </p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={logout}>
          <Icon name="logout" size={18} /> {t("nav.logout")}
        </button>
      </header>
      <nav className="tabs tabs--links" aria-label={t("profile.sections")}>
        <NavLink to="/profile" end>
          {t("profile.tabs.overview")}
        </NavLink>
        <NavLink to="/profile/bookings">{t("profile.tabs.bookings")}</NavLink>
        <NavLink to="/profile/favorites">{t("profile.tabs.favorites")}</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
