const WORDS = Array.from({ length: 8 }, (_, i) => i);

function Strip({ className }) {
  // Two identical groups make the loop seamless
  return (
    <div className={`tape ${className}`}>
      <div>
        {[0, 1].map((group) => (
          <span key={group}>{WORDS.map((i) => <b key={i}>AUCTION BID</b>)}</span>
        ))}
      </div>
    </div>
  );
}

export default function Tape() {
  return (
    <div className="tapes" aria-hidden="true">
      <Strip className="one" />
      <Strip className="two" />
    </div>
  );
}
