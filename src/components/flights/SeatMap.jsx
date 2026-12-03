import { memo } from "react";
import { useTranslation } from "../../hooks/useTranslation.js";

// Cabin seen from above. Each seat is a button (keyboard + screen readers); taken seats are disabled.
function SeatMap({ rows, taken, selectedId, onSelect }) {
  const { t } = useTranslation();
  return (
    <div className="seatmap" role="group" aria-label={t("booking.seatMap")}>
      <div className="seatmap__nose" aria-hidden="true" />
      {rows.map((row, index) => {
        const cabinHeader = index === 0 || rows[index - 1].cabin !== row.cabin;
        return (
          <div key={row.row}>
            {cabinHeader && <p className={`seatmap__cabin seatmap__cabin--${row.cabin}`}>{t(`cabin.${row.cabin}`)}</p>}
            <div className={`seatmap__row seatmap__row--${row.cabin} ${row.exit ? "is-exit" : ""}`}>
              <span className="seatmap__num" aria-hidden="true">
                {row.row}
              </span>
              {row.cells.map((seat, i) =>
                seat ? (
                  <button
                    key={seat.id}
                    type="button"
                    className={`seat ${taken.has(seat.id) ? "is-taken" : ""} ${selectedId === seat.id ? "is-selected" : ""} ${seat.exit || seat.front ? "is-extra" : ""}`}
                    disabled={taken.has(seat.id)}
                    aria-pressed={selectedId === seat.id}
                    aria-label={`${t("booking.seat")} ${seat.id}${taken.has(seat.id) ? `, ${t("booking.taken")}` : ""}`}
                    onClick={() => onSelect(seat.id)}
                  >
                    {seat.letter}
                  </button>
                ) : (
                  <span key={`aisle-${i}`} className="seatmap__aisle" aria-hidden="true" />
                ),
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default memo(SeatMap);
