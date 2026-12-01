const INK = "#121014";

// Picks a picture from the title because the backend stores no item image
export const artType = (title = "") =>
  /vr|head ?set/i.test(title) ? "vr" : /glass/i.test(title) ? "glasses" : /camera/i.test(title) ? "camera" : "box";

const SHAPES = {
  box: (
    <>
      <rect x="105" y="130" width="190" height="115" rx="14" fill="#fff" />
      <rect x="92" y="100" width="216" height="45" rx="12" fill="#d9d4de" />
      <rect x="182" y="100" width="36" height="145" fill="#ff1fb4" />
      <path d="M200 100c-70-60-80 10 0 0 80 10 70-60 0 0" fill="none" stroke="#ff1fb4" strokeWidth="14" />
    </>
  ),
  vr: (
    <>
      <path d="M62 150C50 70 350 70 338 150" fill="none" stroke={INK} strokeWidth="18" />
      <rect x="70" y="105" width="260" height="125" rx="52" fill="#fff" />
      <rect x="86" y="121" width="228" height="82" rx="38" fill={INK} />
      <path d="M180 230q20-34 40 0z" fill="#d9d4de" />
      <path d="M112 146q22-16 58-14" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".55" />
      <circle cx="286" cy="176" r="7" fill="#ff1fb4" />
    </>
  ),
  glasses: (
    <>
      <g fill="#ffffff40" stroke={INK} strokeWidth="14" strokeLinejoin="round">
        <path d="M62 128h112q8 0 7 12c-5 50-23 72-61 72s-60-28-66-70q-1-14 8-14Z" />
        <path d="M226 128h112q9 0 8 14c-6 42-28 70-66 70s-56-22-61-72q-1-12 7-12Z" />
        <path d="M180 142q20-18 40 0M56 138 24 112M344 138l32-26" fill="none" />
      </g>
      <path d="M78 150l30-10M242 150l30-10" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
      <circle cx="62" cy="140" r="6" fill="#fff" />
    </>
  ),
  camera: (
    <>
      <rect x="130" y="70" width="90" height="40" rx="12" fill={INK} />
      <rect x="68" y="95" width="264" height="150" rx="26" fill="#fff" />
      <rect x="68" y="130" width="264" height="82" fill={INK} />
      <circle cx="200" cy="171" r="66" fill="#d9d4de" />
      <circle cx="200" cy="171" r="50" fill={INK} />
      <circle cx="200" cy="171" r="27" fill="#4a2f6b" />
      <circle cx="187" cy="157" r="9" fill="#fff" opacity=".8" />
      <rect x="262" y="107" width="46" height="14" rx="5" fill="#ff1fb4" />
    </>
  ),
};

export default function ItemArt({ type, label }) {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label={label}>
      <circle cx="200" cy="155" r="128" fill="#ffffff1f" />
      <ellipse cx="200" cy="262" rx="120" ry="12" fill="#0003" />
      <g transform="rotate(-6 200 160)">{SHAPES[type]}</g>
    </svg>
  );
}
