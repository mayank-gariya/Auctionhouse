import { useEffect, useRef, useState } from "react";

const WIDTH = 1200;
const HEIGHT = 1500;
const PATH = "M600 20C600 180 320 170 320 380S880 560 880 790S320 990 320 1200S600 1340 600 1480";

// y is where the road bends beside each step
const STEPS = [
  { y: 380, side: "right", title: "Find the auction", text: "Join it or create your own" },
  { y: 790, side: "left", title: "Invite your friends", text: "Bring them to the same room" },
  { y: 1200, side: "right", title: "Place a bid", text: "Highest bid wins" },
];

export default function StepsPath() {
  const area = useRef(null);
  const trail = useRef(null);
  const [progress, setProgress] = useState(0);
  const [reached, setReached] = useState(0);

  useEffect(() => {
    const path = trail.current;
    const total = path.getTotalLength();
    // The road only travels downward, so a height maps to exactly one length
    const lengthAt = (y) => {
      let low = 0;
      let high = total;
      for (let i = 0; i < 20; i++) {
        const middle = (low + high) / 2;
        if (path.getPointAtLength(middle).y < y) low = middle;
        else high = middle;
      }
      return low / total;
    };

    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let current = 0;
    let last = performance.now();
    let frame;

    const step = (now) => {
      if (!area.current) return; // unmounted before the frame ran
      const box = area.current.getBoundingClientRect();
      const tipY = ((window.innerHeight * 0.68 - box.top) / box.height) * HEIGHT;
      const target = lengthAt(tipY);
      // Eases toward the scroll position at the same speed on any refresh rate
      const ease = instant ? 1 : 1 - Math.exp(-(now - last) / 160);
      last = now;
      current += (target - current) * ease;
      setProgress(current);
      const y = path.getPointAtLength(current * total).y;
      setReached(STEPS.filter((item) => y >= item.y - 60).length);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section id="steps" className="steps">
      <header>
        <p>How it works</p>
        <h2 className="serif">Steps to <em>Follow !</em></h2>
      </header>

      <div className="road" ref={area}>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          <mask id="walked" maskUnits="userSpaceOnUse" x="0" y="0" width={WIDTH} height={HEIGHT}>
            <path d={PATH} pathLength="1" fill="none" stroke="#fff" strokeWidth="80" strokeLinecap="round"
              strokeDasharray="1 2" strokeDashoffset={1 - progress} opacity={progress > 0.002 ? 1 : 0} />
          </mask>
          <path ref={trail} className="road-bed" d={PATH} />
          <g mask="url(#walked)">
            <path className="road-edge" d={PATH} />
            <path className="road-surface" d={PATH} />
            <path className="road-line" d={PATH} />
          </g>
        </svg>

        <ol>
          {STEPS.map((item, i) => (
            <li key={item.title} className={`${item.side} ${i < reached ? "in" : ""}`}
              style={{ top: `${(item.y / HEIGHT) * 100}%` }}>
              <span className="number">0{i + 1}</span>
              <h3 className="serif">{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
