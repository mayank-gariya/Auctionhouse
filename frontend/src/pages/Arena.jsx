import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Opening from "../components/Opening.jsx";
import CrabScene from "../components/CrabScene.jsx";
import { LIMITS, isRoomId } from "../utils/validation.js";

function CardForm({ mode, label, hint, placeholder, button }) {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");

  function submit(event) {
    event.preventDefault();
    if (!value.trim()) return setMessage(`Please enter the ${placeholder.toLowerCase()}.`);
    if (mode === "join" && !isRoomId(value.trim())) return setMessage("That Auction ID is not valid.");
    navigate("/character", { state: { mode, value: value.trim() } });
  }

  return (
    <form className={`crab-card ${mode}`} onSubmit={submit} noValidate data-claw>
      <h2 className="serif">{label}</h2>
      <span>{hint}</span>
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder}
        aria-label={placeholder} autoComplete="off"
        maxLength={mode === "host" ? LIMITS.roomNameMax : 24} />
      <button>{button}</button>
      <p role="alert">{message}</p>
    </form>
  );
}

export default function Arena() {
  return (
    <main className="arena">
      <Opening />
      <Link to="/" className="back">← Home</Link>
      <header>
        <h1>Pick a <em>claw</em></h1>
      </header>
      <CrabScene>
        <CardForm mode="host" label="Create Auction" hint="Open a room and be the host"
          placeholder="Auction Name" button="Create" />
        <CardForm mode="join" label="Join Auction" hint="Enter a room and start bidding"
          placeholder="Auction ID" button="Join" />
      </CrabScene>
    </main>
  );
}
