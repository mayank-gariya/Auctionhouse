import { useEffect, useRef } from "react";

// Children sharpen one after another as they scroll up, and fade again on the way back
export function useScrollReveal() {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = [...ref.current.children];
    const update = () => {
      const height = window.innerHeight;
      const progress = (height * 0.98 - ref.current.getBoundingClientRect().top) / (height * 0.34);
      items.forEach((item, i) => {
        const shown = Math.min(1, Math.max(0, progress * (items.length + 1) - i));
        item.style.opacity = 0.12 + shown * 0.88;
        item.style.filter = `blur(${(1 - shown) * 6}px)`;
        item.style.transform = `translateY(${(1 - shown) * 0.3}em)`;
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return ref;
}
