import { useEffect, useRef, useState } from "react";

// Counts from the previous amount to the new one
function useCountUp(target) {
  const [value, setValue] = useState(target);
  const from = useRef(target);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setValue(target);
    const start = from.current;
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.max(0, Math.min(1, (now - began) / 600));
      from.current = Math.round(start + (target - start) * (1 - (1 - t) ** 3));
      setValue(from.current);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}

export default function CurrentBid({ item }) {
  const bidder = item?.highestBidderName;
  const amount = item ? item.currentBid || item.startingPrice : 0;
  const shown = useCountUp(amount);

  return (
    <section className="current-bid" aria-live="polite">
      <h3>{item && !bidder ? "Starting price" : "Current bid"}</h3>
      {/* The key restarts the pop animation on every new amount */}
      <p key={amount} style={{ "--chars": amount.toLocaleString("en-US").length + 1 }} aria-label={item ? `$${amount}` : "No item"}>
        {item ? <><span>$</span>{shown.toLocaleString("en-US")}</> : "—"}
      </p>
      <small>{!item ? "No item on the table" : bidder ? `by ${bidder}` : "No bids yet"}</small>
    </section>
  );
}
