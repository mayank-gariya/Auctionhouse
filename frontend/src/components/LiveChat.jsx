import { useEffect, useRef, useState } from "react";

const COLORS = ["#ff1fb4", "#a58cff", "#4fd1c5", "#ffc933", "#ff7a3d"];
const colorFor = (name) => COLORS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % COLORS.length];

export default function LiveChat({ feed }) {
  const list = useRef(null);
  const [showBids, setShowBids] = useState(true);
  const rows = showBids ? feed : feed.filter((row) => !row.amount);

  useEffect(() => {
    list.current.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [rows.length]);

  return (
    <aside className="chat">
      <label className="bid-toggle">
        <input type="checkbox" role="switch" checked={showBids} onChange={(e) => setShowBids(e.target.checked)} />
        <span aria-hidden="true" />
        Show bids
      </label>
      <ol ref={list} aria-live="polite">
        {rows.map(({ id, text, time, author, amount }) => {
          const name = author || "Auction House";
          return (
            <li key={id} className={amount ? "super" : author ? "" : "system"}>
              <i style={{ background: author ? colorFor(name) : "#fff" }}>{author ? name[0].toUpperCase() : "AH"}</i>
              <p>
                <b>{name}</b>
                <small>{time}</small>
                {amount ? <em>${amount}</em> : null}
                <span>{amount ? "placed a bid" : text}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
