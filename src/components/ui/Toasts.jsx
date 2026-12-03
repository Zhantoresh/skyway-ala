import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "../../hooks/useTranslation.js";
import { toastRemoved } from "../../store/toastsSlice.js";
import Icon from "./Icon.jsx";

function Toast({ toast }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  useEffect(() => {
    const timer = setTimeout(() => dispatch(toastRemoved(toast.id)), toast.kind === "error" ? 7000 : 4000);
    return () => clearTimeout(timer);
  }, [dispatch, toast]);
  return (
    <div className={`toast toast--${toast.kind}`} role={toast.kind === "error" ? "alert" : "status"}>
      <Icon name={toast.kind === "error" ? "info" : "check"} size={18} />
      <span>{t(toast.key, toast.params)}</span>
      <button type="button" className="toast__close" onClick={() => dispatch(toastRemoved(toast.id))} aria-label={t("common.close")}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

export default function Toasts() {
  const toasts = useSelector((state) => state.toasts);
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
