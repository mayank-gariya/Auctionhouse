import { useEffect, useRef } from "react";

const SPEED = 70;
const COPIES = [0, 1, 2, 3];

export default function WaveText() {
  const path = useRef(null);
  const unit = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame;
    let offset = 0;
    let last;

    const step = (now) => {
      if (!path.current) return; // unmounted before the frame ran
      // Length of one sentence; wrapping by it makes the loop seamless
      const length = unit.current.getComputedTextLength();
      if (last && length) offset = (offset + ((now - last) / 1000) * SPEED) % length;
      last = now;
      path.current.setAttribute("startOffset", -offset);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <svg className="loop" viewBox="0 0 1200 160" aria-label="Start bidding, create a room and add friends">
      <path id="wave" d="M-80 20C100 20 280 120 480 120S760 30 940 40S1150 110 1300 130" fill="none" />
      <text>
        <textPath ref={path} href="#wave">
          {COPIES.map((i) => (
            <tspan key={i} ref={i ? null : unit} className="sentence">
              the best Auction around ! Start <tspan className="accent">Bidding</tspan> - Create Room Added{" "}
              <tspan className="accent">Friends</tspan> Start bidding -{" "}
            </tspan>
          ))}
        </textPath>
      </text>
    </svg>
  );
}
