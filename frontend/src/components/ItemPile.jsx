import { useEffect, useRef, useState } from "react";
import ItemArt, { artType } from "./ItemArt.jsx";

const VISIBLE = 5;

// Waiting lots stacked on top of each other; a card slides off to the right when it leaves the queue
export default function ItemPile({ items }) {
  const previous = useRef(items);
  const [leaving, setLeaving] = useState([]);
  const signature = items.map((item) => item.id).join();

  useEffect(() => {
    const gone = previous.current.filter((old) => !items.some((item) => item.id === old.id));
    previous.current = items;
    if (!gone.length) return;
    setLeaving((list) => [...list, ...gone]);
    setTimeout(() => setLeaving((list) => list.filter((item) => !gone.includes(item))), 900);
  }, [signature]);

  const card = (item, props) => (
    <li key={item.id} {...props}>
      <span className="thumb"><ItemArt type={artType(item.title)} label="" /></span>
      <span><strong>{item.title}</strong><small>Starts at ${item.startingPrice}</small></span>
    </li>
  );

  return (
    <section className="pile">
      <h3>Up next <small>{items.length}</small></h3>
      <ul style={{ height: 92 + Math.max(0, Math.min(items.length, VISIBLE) - 1) * 46 }}>
        {items.slice(0, VISIBLE).map((item, i) =>
          card(item, { style: { top: i * 46, zIndex: VISIBLE - i, rotate: `${i % 2 ? 1.5 : -1.5}deg` } }))}
        {leaving.map((item) => card(item, { className: "fly", style: { top: 0, zIndex: 10 } }))}
      </ul>
      {!items.length && <p>No items waiting.</p>}
      {items.length > VISIBLE && <p>+{items.length - VISIBLE} more</p>}
    </section>
  );
}
