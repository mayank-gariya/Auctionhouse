import { CHARACTERS } from "../data/characters.js";

export default function Avatar({ id, size = 72 }) {
  const c = CHARACTERS.find((item) => item.id === id);

  if (!c) return <span aria-label="Bidder">🙂</span>;

  return (
    <img src={c.image} alt={c.name} width={size} height={size} draggable="false"
      style={{ objectFit: "cover", borderRadius: "50%" }} />
  );
}