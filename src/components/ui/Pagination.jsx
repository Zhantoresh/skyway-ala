import { useTranslation } from "../../hooks/useTranslation.js";
import Icon from "./Icon.jsx";

export default function Pagination({ page, totalPages, onChange }) {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;
  const pages = new Set([1, totalPages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= totalPages));
  const sorted = [...pages].sort((a, b) => a - b);
  return (
    <nav className="pagination" aria-label={t("list.pagination")}>
      <button type="button" className="btn btn--ghost btn--icon" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label={t("list.prev")}>
        <Icon name="chevronLeft" />
      </button>
      {sorted.map((p, i) => (
        <span key={p} className="pagination__item">
          {i > 0 && p - sorted[i - 1] > 1 && <span className="pagination__gap">…</span>}
          <button type="button" className={`pagination__page ${p === page ? "is-current" : ""}`} aria-current={p === page ? "page" : undefined} onClick={() => onChange(p)}>
            {p}
          </button>
        </span>
      ))}
      <button type="button" className="btn btn--ghost btn--icon" disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label={t("list.next")}>
        <Icon name="chevronRight" />
      </button>
    </nav>
  );
}
