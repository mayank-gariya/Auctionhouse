import { Link } from "react-router-dom";

const CALLS = ["Going once.", "Going twice.", "Sold!"];

export default function GavelCard() {
  return (
    <article className="gavel-card">
      <svg viewBox="0 0 220 130" aria-hidden="true">
        <g className="gavel-impact" fill="none" stroke="#ff1fb4" strokeWidth="4" strokeLinecap="round">
          <path d="M42 92L22 80M54 82L46 62M142 92l20-12M130 82l8-20" />
        </g>
        <g className="gavel">
          <rect x="98" y="52" width="104" height="12" rx="6" fill="#fff" />
          <rect x="72" y="26" width="40" height="64" rx="9" fill="#fff" />
          <path d="M72 40h40M72 76h40" stroke="#ff1fb4" strokeWidth="6" />
        </g>
        <rect x="52" y="98" width="80" height="12" rx="6" fill="#fff" />
        <rect x="40" y="112" width="104" height="10" rx="5" fill="#ff1fb4" />
      </svg>

      <h2>{CALLS.map((call) => <span key={call}>{call} </span>)}</h2>
      <p>Your room, your items, your friends fighting for the last bid.</p>
      <Link to="/arena">Start an auction →</Link>
    </article>
  );
}
