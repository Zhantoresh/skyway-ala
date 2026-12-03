import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import AuthLayout from "../components/layout/AuthLayout.jsx";
import Field from "../components/ui/Field.jsx";
import Icon from "../components/ui/Icon.jsx";
import StateMessage from "../components/ui/StateMessage.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { authErrorKey, signUpWithEmail } from "../services/firebase/auth.js";
import { passwordChecks, validateSignup } from "../services/schemas/password.js";
import { GateSign } from "./LoginPage.jsx";

export default function SignupPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from ?? "/profile";
  const [values, setValues] = useState({ displayName: "", email: "", password: "", confirm: "", website: "" });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState({ busy: false, error: null });
  const [openedAt] = useState(() => performance.now());
  useDocumentTitle(t("auth.signupTitle"));

  const errors = validateSignup(values);
  const checks = passwordChecks(values.password);
  const show = (field) => (submitted || touched[field] ? errors[field] : null);
  const change = (field) => (event) => setValues((prev) => ({ ...prev, [field]: event.target.value }));
  const blur = (field) => () => setTouched((prev) => ({ ...prev, [field]: true }));

  if (loading) return <StateMessage kind="loading" />;
  if (user && !status.busy) return <Navigate to={from} replace />;

  async function submit(event) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    // bot protection without keys: a hidden "website" field people never fill,
    // and a minimum time on the form (scripts submit instantly)
    if (values.website || performance.now() - openedAt < 2500) {
      setStatus({ busy: false, error: "auth.errors.bot" });
      return;
    }
    setStatus({ busy: true, error: null });
    try {
      await signUpWithEmail(values);
      navigate(from, { replace: true });
    } catch (err) {
      setStatus({ busy: false, error: authErrorKey(err) });
    }
  }

  return (
    <AuthLayout title={t("auth.signupTitle")} subtitle={t("auth.signupSubtitle")} aside={<GateSign label={t("auth.gateSignup")} />}>
      <form className="form" onSubmit={submit} noValidate>
        <Field label={t("auth.name")} error={show("displayName")}>
          {(props) => <input {...props} className="input" autoComplete="name" value={values.displayName} onChange={change("displayName")} onBlur={blur("displayName")} />}
        </Field>
        <Field label={t("auth.email")} error={show("email")}>
          {(props) => <input {...props} className="input" type="email" autoComplete="email" value={values.email} onChange={change("email")} onBlur={blur("email")} />}
        </Field>
        <Field label={t("auth.password")} error={show("password")}>
          {(props) => <input {...props} className="input" type="password" autoComplete="new-password" value={values.password} onChange={change("password")} onBlur={blur("password")} />}
        </Field>
        <ul className="pw-checks" aria-label={t("auth.passwordRules")}>
          {Object.entries(checks).map(([rule, ok]) => (
            <li key={rule} className={ok ? "is-ok" : ""}>
              <Icon name={ok ? "check" : "close"} size={16} /> {t(`auth.rules.${rule}`)}
            </li>
          ))}
        </ul>
        <Field label={t("auth.confirm")} error={show("confirm")}>
          {(props) => <input {...props} className="input" type="password" autoComplete="new-password" value={values.confirm} onChange={change("confirm")} onBlur={blur("confirm")} />}
        </Field>
        <div className="honeypot" aria-hidden="true">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={values.website} onChange={change("website")} />
          </label>
        </div>
        {status.error && (
          <p className="form__error" role="alert">
            {t(status.error)}
          </p>
        )}
        <button type="submit" className="btn btn--primary btn--block" disabled={status.busy}>
          {status.busy ? t("auth.creating") : t("auth.signup")}
        </button>
        <p className="form__switch">
          {t("auth.haveAccount")} <Link to="/login" state={location.state}>{t("nav.login")}</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
