// Theme decorations: falling snow for New Year (CSS only, hidden for reduced motion).
export default function Seasonal({ theme }) {
  if (theme !== "newyear") return null;
  return (
    <div className="snow" aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => (
        <span key={i} style={{ "--x": `${(i * 37) % 100}%`, "--d": `${8 + (i % 7)}s`, "--delay": `${-(i * 1.3) % 9}s`, "--s": `${0.6 + (i % 4) * 0.25}` }}>
          ❄
        </span>
      ))}
    </div>
  );
}
