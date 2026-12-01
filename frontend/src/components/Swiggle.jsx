import { useEffect, useRef } from "react";

const AMPLITUDE = 6;
const WAVELENGTH = 85;
const SPEED = 2.2;

// Redraws the base curve with a sine wave travelling along it
export default function Swiggle({ base, className, align }) {
  const guide = useRef(null);
  const line = useRef(null);

  useEffect(() => {
    const source = guide.current;
    const length = source.getTotalLength();
    const points = Array.from({ length: 81 }, (_, i) => {
      const s = (length * i) / 80;
      const at = source.getPointAtLength(s);
      const before = source.getPointAtLength(Math.max(0, s - 1));
      const after = source.getPointAtLength(Math.min(length, s + 1));
      const size = Math.hypot(after.x - before.x, after.y - before.y) || 1;
      return { s, x: at.x, y: at.y, nx: (before.y - after.y) / size, ny: (after.x - before.x) / size };
    });
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;

    const draw = (time) => {
      if (!line.current) return; // unmounted before the frame ran
      const d = points.map((p) => {
        const shift = still ? 0 : AMPLITUDE * Math.sin((p.s / WAVELENGTH) * Math.PI * 2 - (time / 1000) * SPEED);
        return `${(p.x + p.nx * shift).toFixed(2)} ${(p.y + p.ny * shift).toFixed(2)}`;
      });
      line.current.setAttribute("d", `M${d.join("L")}`);
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [base]);

  return (
    <svg className={`swiggle ${className}`} viewBox="0 0 160 140" preserveAspectRatio={align} aria-hidden="true">
      <path ref={guide} d={base} fill="none" stroke="none" />
      <path ref={line} className="swiggle-line" />
    </svg>
  );
}
