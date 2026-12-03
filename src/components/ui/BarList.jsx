// Horizontal bars for one measure (a single series: one hue, value labels in text color).
// Each bar is a button: clicking filters or navigates (onSelect), the selected one is marked.
export default function BarList({ items, onSelect, selected, format = (v) => v, label }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ul className="barlist" aria-label={label}>
      {items.map((item) => (
        <li key={item.key}>
          <button
            type="button"
            className={`barlist__row ${selected === item.key ? "is-selected" : ""}`}
            aria-pressed={onSelect ? selected === item.key : undefined}
            onClick={onSelect ? () => onSelect(item.key) : undefined}
            disabled={!onSelect}
            title={`${item.label}: ${format(item.value)}`}
          >
            <span className="barlist__label">{item.label}</span>
            <span className="barlist__track" aria-hidden="true">
              <span className="barlist__bar" style={{ width: `${(item.value / max) * 100}%` }} />
            </span>
            <span className="barlist__value">{format(item.value)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
