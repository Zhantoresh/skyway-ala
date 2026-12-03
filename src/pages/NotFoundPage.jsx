import { Link, useLocation } from "react-router";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useTranslation } from "../hooks/useTranslation.js";
import FlapText from "../components/board/FlapText.jsx";

export default function NotFoundPage() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  useDocumentTitle(t("notFound.title"));
  return (
    <div className="not-found">
      <div className="not-found__board" aria-hidden="true">
        <FlapText text="GATE 404" length={8} />
        <FlapText text={t("notFound.remark")} length={10} delay={300} />
      </div>
      <h1>{t("notFound.title")}</h1>
      <p className="page-head__sub">{t("notFound.text", { path: pathname })}</p>
      <div className="form__actions">
        <Link to="/" className="btn btn--sign">
          {t("common.home")}
        </Link>
        <Link to="/flights" className="btn btn--ghost">
          {t("home.signs.departures")}
        </Link>
      </div>
    </div>
  );
}
