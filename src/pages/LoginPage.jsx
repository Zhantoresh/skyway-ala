import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import AuthLayout from "../components/layout/AuthLayout.jsx";
import Field from "../components/ui/Field.jsx";
import StateMessage from "../components/ui/StateMessage.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { authErrorKey, resetPassword, signInWithEmail, signInWithGoogle } from "../services/firebase/auth.js";
import { EMAIL_PATTERN } from "../services/schemas/password.js";

export default function LoginPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from ?? "/profile";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ busy: false, error: null, info: null });
  useDocumentTitle(t("auth.loginTitle"));

  if (loading) return <StateMessage kind="loading" />;
  if (user && !status.busy) return <Navigate to={from} replace />;

  async function run(action) {
    setStatus({ busy: true, error: null, info: null });
    try {
      await action();
      navigate(from, { replace: true });
    } catch (err) {
      setStatus({ busy: false, error: authErrorKey(err), info: null });
    }
  }

  function submit(event) {
    event.preventDefault();
    const next = {};
    if (!EMAIL_PATTERN.test(email.trim())) next.email = "validation.email";
    if (!password) next.password = "validation.required";
    setErrors(next);
    if (Object.keys(next).length === 0) run(() => signInWithEmail(email, password));
  }

  async function forgot() {
    if (!EMAIL_PATTERN.test(email.trim())) {
      setErrors({ email: "auth.resetNeedsEmail" });
      return;
    }
    try {
      await resetPassword(email);
      setStatus({ busy: false, error: null, info: "auth.resetSent" });
    } catch (err) {
      setStatus({ busy: false, error: authErrorKey(err), info: null });
    }
  }

  return (
    <AuthLayout
      title={t("auth.loginTitle")}
      subtitle={location.state?.from ? t("auth.loginToContinue") : t("auth.loginSubtitle")}
      aside={<GateSign label={t("auth.gateLogin")} />}
    >
      <form className="form" onSubmit={submit} noValidate>
        <Field label={t("auth.email")} error={errors.email}>
          {(props) => <input {...props} className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label={t("auth.password")} error={errors.password}>
          {(props) => <input {...props} className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        {status.error && (
          <p className="form__error" role="alert">
            {t(status.error)}
          </p>
        )}
        {status.info && (
          <p className="form__info" role="status">
            {t(status.info)}
          </p>
        )}
        <button type="submit" className="btn btn--primary btn--block" disabled={status.busy}>
          {status.busy ? t("auth.signingIn") : t("auth.login")}
        </button>
        <button type="button" className="link-button" onClick={forgot}>
          {t("auth.forgot")}
        </button>
        <div className="form__or">
          <span>{t("auth.or")}</span>
        </div>
        <button type="button" className="btn btn--ghost btn--block" disabled={status.busy} onClick={() => run(signInWithGoogle)}>
          <GoogleMark /> {t("auth.google")}
        </button>
        <p className="form__switch">
          {t("auth.noAccount")} <Link to="/signup" state={location.state}>{t("nav.signup")}</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export function GateSign({ label }) {
  return (
    <div className="gate-sign">
      <span className="gate-sign__letter">A</span>
      <span className="gate-sign__text">{label}</span>
    </div>
  );
}

export function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
