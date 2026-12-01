import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ScrollText from "./ScrollText.jsx";
import { DUMMY_AUCTIONS } from "../data/dummyAuctions.js";
import { useScrollReveal } from "../hooks/useScrollReveal.js";
import ItemArt from "./ItemArt.jsx";

const Picture = ({ auction }) => (
  <span className="picture">
    <ItemArt type={auction.art} label={auction.item} />
    <span className="badge">Sample</span>
  </span>
);

function CardDetails({ auction, number }) {
  const ref = useScrollReveal();

  return (
    <span className="info" ref={ref}>
      <span className="eyebrow-line">
        <b>{auction.title}</b>
        <span>0{number} / 0{DUMMY_AUCTIONS.length}</span>
      </span>
      <strong className="serif">{auction.item}</strong>
      <span className="blurb">{auction.description}</span>
      <span className="prices">
        <span><small>Current bid</small><em>${auction.current}</em></span>
        <span><small>Started at</small>${auction.start}</span>
      </span>
      <span className="card-foot">
        <span className="initial">{auction.seller[0]}</span>
        <span className="who">{auction.seller}<small>{auction.date}</small></span>
        <span className="view">View →</span>
      </span>
    </span>
  );
}

function FullCard({ auction, from, onClose }) {
  const card = useRef(null);

  useLayoutEffect(() => {
    // Grows from the clicked card into the full view
    const to = card.current.getBoundingClientRect();
    const x = from.left + from.width / 2 - (to.left + to.width / 2);
    const y = from.top + from.height / 2 - (to.top + to.height / 2);
    card.current.animate(
      [{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width}, ${from.height / to.height})` }, { transform: "none" }],
      { duration: 550, easing: "cubic-bezier(.2,.85,.2,1)" }
    );
  }, [from]);

  useEffect(() => {
    const key = (event) => event.key === "Escape" && onClose();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  return (
    <div className="modal" onClick={onClose}>
      <article ref={card} className={`full-card c${auction.id}`} role="dialog" aria-modal="true"
        aria-label={auction.title} onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label="Close">✕</button>
        <Picture auction={auction} />
        <div>
          <h3 className="serif">{auction.title}</h3>
          <p>{auction.description}</p>
          <dl>
            <div><dt>Item</dt><dd>{auction.item}</dd></div>
            <div><dt>Seller</dt><dd>{auction.seller}</dd></div>
            <div><dt>Starting price</dt><dd>${auction.start}</dd></div>
            <div><dt>Current bid</dt><dd>${auction.current}</dd></div>
            <div><dt>Date and time</dt><dd>{auction.date}</dd></div>
            <div><dt>Venue</dt><dd>{auction.venue}</dd></div>
            <div><dt>Auctions hosted</dt><dd>{auction.hosted}</dd></div>
          </dl>
          <table>
            <thead><tr><th>Bidder</th><th>Item</th><th>Starting</th><th>Sold</th></tr></thead>
            <tbody>
              {auction.results.map(([name, item, start, sold]) => (
                <tr key={name}><td>{name}</td><td>{item}</td><td>${start}</td><td>${sold}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  );
}

export default function DummyAuctions() {
  const [open, setOpen] = useState(null);
  const list = useRef(null);
  const [close] = useState(() => () => setOpen(null));

  useEffect(() => {
    const slots = [...list.current.children];
    // Cards underneath shrink a little as the next one slides over them
    const update = () => {
      slots.slice(0, -1).forEach((slot, i) => {
        const card = slot.firstElementChild;
        const gap = slots[i + 1].getBoundingClientRect().top - slot.getBoundingClientRect().top;
        const covered = Math.min(1, Math.max(0, 1 - gap / slot.offsetHeight));
        card.style.scale = 1 - covered * 0.06;
        card.style.filter = `brightness(${1 - covered * 0.18})`;
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <section className="dummy">
      <header>
        <ScrollText as="h2" className="serif" text="Sample Auctions" />
        <ScrollText text="Demonstration data. Click a card to see it in full." />
      </header>

      <div className="stack" ref={list}>
        {DUMMY_AUCTIONS.map((a, i) => (
          <div key={a.id} className="slot" style={{ top: `${70 + i * 26}px` }}>
            <button className={`stack-card c${a.id}`}
              onClick={(e) => setOpen({ auction: a, from: e.currentTarget.getBoundingClientRect() })}>
              <Picture auction={a} />
              <CardDetails auction={a} number={i + 1} />
            </button>
          </div>
        ))}
      </div>

      {open && <FullCard auction={open.auction} from={open.from} onClose={close} />}
    </section>
  );
}
