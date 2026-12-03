import Alatau from "../board/Alatau.jsx";

// Two-column frame for Login / Signup: the form and a quiet "boarding gate" panel.
export default function AuthLayout({ title, subtitle, children, aside }) {
  return (
    <div className="auth">
      <section className="auth__form">
        <h1>{title}</h1>
        {subtitle && <p className="page-head__sub">{subtitle}</p>}
        {children}
      </section>
      <aside className="auth__aside" aria-hidden="true">
        <div className="auth__gate">{aside}</div>
        <Alatau />
      </aside>
    </div>
  );
}
