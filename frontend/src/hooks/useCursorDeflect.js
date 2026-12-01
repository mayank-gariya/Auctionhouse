import { useEffect, useRef } from "react";

// Pushes [data-deflect] children away from the mouse; a number in the attribute sets the distance
export function useCursorDeflect(strength = 14, radius = 300) {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = [...ref.current.querySelectorAll("[data-deflect]")];

    const reset = () => items.forEach((item) => { item.style.translate = "0px 0px"; });
    const move = (event) => {
      if (event.pointerType === "touch") return;
      items.forEach((item) => {
        const box = item.getBoundingClientRect();
        // Distance to the nearest edge, so wide elements react along their whole width
        const gapX = Math.max(box.left - event.clientX, 0, event.clientX - box.right);
        const gapY = Math.max(box.top - event.clientY, 0, event.clientY - box.bottom);
        const force = Math.max(0, 1 - Math.hypot(gapX, gapY) / radius) * (Number(item.dataset.deflect) || strength);
        const dx = box.left + box.width / 2 - event.clientX;
        const dy = box.top + box.height / 2 - event.clientY;
        // The large floor keeps small mouse movements from flipping the direction
        const length = Math.max(Math.hypot(dx, dy), radius);
        item.style.translate = `${(dx / length) * force}px ${(dy / length) * force}px`;
      });
    };

    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
    };
  }, [strength, radius]);

  return ref;
}
