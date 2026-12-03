// Grey placeholder rows while data loads (keeps the layout from jumping).
export default function Skeleton({ rows = 5, height = 56 }) {
  return (
    <div className="skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="skeleton__row" style={{ height }} />
      ))}
    </div>
  );
}
