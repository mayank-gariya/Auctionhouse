import { useLayoutEffect, useRef, useState } from "react";
import logo from "../assets/logo.png";

const SPIN = 1300;
const LAUNCH = 1100;
const SLIDE = 900;
const SPARKS = Array.from({ length: 28 }, (_, i) => i);

export default function Opening() {
  const root = useRef(null);
  // People who prefer reduced motion only get the panel slide
  const [full] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [done, setDone] = useState(false);

  useLayoutEffect(() => {
    if (done) return;
    const running = [];
    const play = (selector, frames, options) =>
      root.current.querySelectorAll(selector).forEach((element) => {
        running.push(element.animate(frames, { fill: "both", ...options }));
      });

    const slideAt = full ? SPIN + LAUNCH - 250 : 250;

    if (full) {
      // Fast turntable spin around the vertical axis, ending face forward
      play(".opening-logo", [
        { transform: "perspective(600px) rotateY(0deg) scale(.6)" },
        { transform: "perspective(600px) rotateY(360deg) scale(1)", offset: 0.3 },
        { transform: "perspective(600px) rotateY(2160deg) scale(1)" },
      ], { duration: SPIN, easing: "cubic-bezier(.45,0,.35,1)" });

      // Small dip before lifting off
      play(".opening-rocket", [
        { transform: "translateY(0)" },
        { transform: "translateY(5vh)", offset: 0.22, easing: "cubic-bezier(.6,0,.9,.4)" },
        { transform: "translateY(-175vh)" },
      ], { duration: LAUNCH, delay: SPIN, easing: "ease-out" });

      play(".opening-beam", [
        { opacity: 0, transform: "scaleY(0)" },
        { opacity: 0.8, transform: "scaleY(.35)", offset: 0.2 },
        { opacity: 1, transform: "scaleY(1)" },
      ], { duration: LAUNCH, delay: SPIN });

      root.current.querySelectorAll(".opening-spark").forEach((spark, i) => {
        const drift = ((i * 37) % 120) - 60;
        running.push(spark.animate([
          { opacity: 0, transform: "translate(0, 0)" },
          { opacity: 1, offset: 0.15 },
          { opacity: 0, transform: `translate(${drift}px, ${160 + ((i * 53) % 220)}px)` },
        ], { duration: 450 + ((i * 29) % 300), delay: SPIN + i * 28, easing: "ease-in" }));
      });
    } else {
      play(".opening-rocket", [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
    }

    const slide = { duration: SLIDE, delay: slideAt, easing: "cubic-bezier(.76,0,.24,1)" };
    play(".opening-half.left", [{ transform: "translateY(0)" }, { transform: "translateY(-101%)" }], slide);
    play(".opening-half.right", [{ transform: "translateY(0)" }, { transform: "translateY(101%)" }], slide);

    const timer = setTimeout(() => setDone(true), slideAt + SLIDE);

    return () => {
      clearTimeout(timer);
      running.forEach((animation) => animation.cancel());
    };
  }, [full, done]);

  if (done) return null;

  return (
    <div ref={root} className="opening" aria-hidden="true" onClick={() => setDone(true)}>
      <div className="opening-half left" />
      <div className="opening-half right" />
      <div className="opening-rocket">
        {full && <div className="opening-beam" />}
        {full && SPARKS.map((i) => (
          <i key={i} className="opening-spark" style={{ left: `${30 + ((i * 17) % 40)}%` }} />
        ))}
        <img src={logo} alt="" className="opening-logo" />
      </div>
    </div>
  );
}
