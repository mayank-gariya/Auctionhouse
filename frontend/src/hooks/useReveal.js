import { useEffect, useRef } from "react";

// Toggles "in" on each [data-reveal] wrapper, so the reveal replays after scrolling away
export function useReveal() {
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
        if (intersectionRatio >= 0.25) target.classList.add("in");
        else if (!isIntersecting) target.classList.remove("in");
      }),
      { threshold: [0, 0.25] }
    );
    ref.current.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return ref;
}
