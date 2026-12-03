import { memo, useEffect, useState } from "react";

const SPIN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const FlapCell = memo(function FlapCell({ char, delay }) {
  const [shown, setShown] = useState(" ");
  const [flipping, setFlipping] = useState(false);
  useEffect(() => {
    if (reducedMotion()) {
      const id = setTimeout(() => setShown(char), 0);
      return () => clearTimeout(id);
    }
    let step = 0;
    const steps = 3 + Math.floor(Math.random() * 4);
    let interval = null;
    const start = setTimeout(() => {
      setFlipping(true);
      interval = setInterval(() => {
        step += 1;
        if (step >= steps) {
          clearInterval(interval);
          setShown(char);
          setFlipping(false);
        } else {
          setShown(SPIN[Math.floor(Math.random() * SPIN.length)]);
        }
      }, 55);
    }, delay);
    return () => {
      clearTimeout(start);
      clearInterval(interval);
      setFlipping(false);
    };
  }, [char, delay]);

  return (
    <span className={`flap ${flipping ? "flap--moving" : ""}`} aria-hidden="true">
      <span className="flap__char">{shown === " " ? "\u00a0" : shown}</span>
    </span>
  );
});

export default function FlapText({ text, length, delay = 0, className = "" }) {
  const value = String(text ?? "").toUpperCase().padEnd(length, " ").slice(0, length);
  return (
    <span className={`flaps ${className}`}>
      <span className="visually-hidden">{text}</span>
      {[...value].map((char, i) => (
        <FlapCell key={i} char={char} delay={delay + i * 28} />
      ))}
    </span>
  );
}