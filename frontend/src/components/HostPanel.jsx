import { useState } from "react";
import { addItem } from "../api/rooms.js";
import TimerSetting from "./TimerSetting.jsx";
import { LIMITS, isAmount } from "../utils/validation.js";

export default function HostPanel({ room, duration, running, emit, onAdded, onError }) {
  const [form, setForm] = useState({ title: "", startingPrice: "", description: "" });
  const [busy, setBusy] = useState(false);
  // Items can only be added before the auction starts
  const closed = room.status !== "waiting";
  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  async function submit(event) {
    event.preventDefault();
    const title = form.title.trim();
    const description = form.description.trim();
    const startingPrice = String(form.startingPrice).trim();
    if (!title || !startingPrice || !description) return onError("Title, starting price and description are required.");
    if (!isAmount(startingPrice)) return onError("Starting price must be 0 or more, with at most two decimals.");

    setBusy(true);
    try {
      await addItem(room._id, { title, description, startingPrice: Number(startingPrice) });
      setForm({ title: "", startingPrice: "", description: "" });
      onAdded();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="host-panel" open>
      <summary>Host panel</summary>
      <TimerSetting duration={duration} running={running} emit={emit} />
      <h3>Add an item</h3>
      <form onSubmit={submit} noValidate>
        <input placeholder="Item title" aria-label="Item title" maxLength={LIMITS.titleMax} disabled={closed} {...field("title")} />
        <input placeholder="Starting price" aria-label="Starting price" type="number" min="0" max={LIMITS.amountMax}
          step="0.01" disabled={closed} {...field("startingPrice")} />
        <textarea placeholder="Description" aria-label="Description" maxLength={LIMITS.descriptionMax} disabled={closed}
          {...field("description")} />
        <button disabled={busy || closed}>Add to auction</button>
        {closed && <small>Items can only be added before the auction starts.</small>}
      </form>
    </details>
  );
}
