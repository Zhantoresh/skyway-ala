import { useId } from "react";
import { useTranslation } from "../../hooks/useTranslation.js";

// Label + control + hint/error, with the right aria attributes. `error` is an i18n key.
export default function Field({ label, error, hint, children, className = "" }) {
  const id = useId();
  const { t } = useTranslation();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`field ${error ? "field--invalid" : ""} ${className}`}>
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
      {error ? (
        <p id={`${id}-error`} className="field__error">
          {t(error)}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="field__hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
