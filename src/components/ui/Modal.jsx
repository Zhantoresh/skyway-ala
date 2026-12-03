import { useEffect, useRef } from "react";
import { useTranslation } from "../../hooks/useTranslation.js";
import Icon from "./Icon.jsx";

// Native <dialog>: focus trap, Esc to close and the backdrop come from the browser.
export default function Modal({ open, onClose, title, children, footer }) {
  const ref = useRef(null);
  const { t } = useTranslation();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className="modal" onClose={onClose} onCancel={onClose} aria-labelledby="modal-title">
      <header className="modal__head">
        <h2 id="modal-title">{title}</h2>
        <button type="button" className="btn btn--ghost btn--icon" onClick={onClose} aria-label={t("common.close")}>
          <Icon name="close" />
        </button>
      </header>
      <div className="modal__body">{open && children}</div>
      {footer && <footer className="modal__foot">{footer}</footer>}
    </dialog>
  );
}
