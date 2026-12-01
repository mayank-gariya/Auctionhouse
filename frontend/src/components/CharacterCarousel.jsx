import { useEffect, useRef } from "react";
import Avatar from "./Avatar.jsx";

// Circle size by distance from the centre, following the Figma frame
const SCALES = [1, 0.61, 0.5, 0.39, 0.32];

const scaleAt = (distance) => {
  const d = Math.min(distance, SCALES.length - 1);
  const low = Math.floor(d);
  const high = Math.ceil(d);
  return SCALES[low] + (SCALES[high] - SCALES[low]) * (d - low);
};

export default function CharacterCarousel({ items, selected, onSelect }) {
  const track = useRef(null);
  const current = items.findIndex((item) => item.id === selected);
  const target = useRef(current);

  const pitch = () => track.current.children[0].offsetWidth;

  const goTo = (index, behavior = "smooth") => {
    target.current = Math.max(0, Math.min(items.length - 1, index));
    track.current.scrollTo({ left: target.current * pitch(), behavior });
  };

  useEffect(() => {
    const el = track.current;
    let frame = 0;
    let wheelAt = 0;

    const paint = () => {
      const position = el.scrollLeft / pitch();
      [...el.children].forEach((child, i) => {
        const d = i - position;
        child.style.setProperty("--scale", scaleAt(Math.abs(d)));
        child.style.setProperty("--push", Math.max(-1, Math.min(1, d)));
        child.style.setProperty("--near", Math.max(0, 1 - Math.abs(d) * 2));
      });
      const centred = items[Math.max(0, Math.min(items.length - 1, Math.round(position)))];
      onSelect(centred.id);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    };
    // A normal mouse wheel moves one character left or right
    const onWheel = (event) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (event.timeStamp - wheelAt < 220) return;
      wheelAt = event.timeStamp;
      goTo(Math.round(el.scrollLeft / pitch()) + Math.sign(event.deltaY));
    };
    const onResize = () => { goTo(target.current, "instant"); paint(); };

    goTo(target.current, "instant");
    paint();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const onKeyDown = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(items.length - 1, current + step));
    track.current.children[next].focus({ preventScroll: true });
    goTo(next);
  };

  return (
    <div className="carousel" ref={track} onKeyDown={onKeyDown} role="group" aria-label="Characters">
      {items.map((item, i) => (
        <button key={item.id} type="button" onClick={() => goTo(i)} title={item.name}
          aria-label={item.name} aria-pressed={item.id === selected}>
          <span><Avatar id={item.id} size="76%" /></span>
        </button>
      ))}
    </div>
  );
}
