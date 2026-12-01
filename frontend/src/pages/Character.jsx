import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import CharacterCarousel from "../components/CharacterCarousel.jsx";
import Opening from "../components/Opening.jsx";
import ErrorPage from "./ErrorPage.jsx";
import { CHARACTERS } from "../data/characters.js";
import { useAuth } from "../context/AuthContext.jsx";
import { createRoom, joinRoom } from "../api/rooms.js";
import { saveCharacter } from "../utils/character.js";

export default function Character() {
  const { state } = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(CHARACTERS[Math.floor((CHARACTERS.length - 1) / 2)].id);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!state) return <Navigate to="/arena" replace />;
  if (error) return <ErrorPage status={error.status} message={error.message} />;

  async function enter() {
    setBusy(true);
    try {
      let roomId = state.value;
      if (state.mode === "host") {
        const data = await createRoom(state.value);
        roomId = data.room._id;
      } else {
        await joinRoom(roomId);
      }
      saveCharacter(roomId, user.id, selected);
      navigate(`/room/${roomId}`);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <main className="picker">
      <Opening />
      <Link to="/arena" className="back">← Back</Link>
      <h1 className="sr-only">Select character</h1>
      <CharacterCarousel items={CHARACTERS} selected={selected} onSelect={setSelected} />
      <button className="ready" onClick={enter} disabled={busy}>Ready</button>
    </main>
  );
}
