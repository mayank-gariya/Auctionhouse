import { EMIT } from "../socket/events.js";

export default function TimerControls({ item, paused, emit }) {
  const running = item?.status === "active";
  const canSell = (running || paused) && Boolean(item.highestBidderId);
  const setStatus = (next) => emit(EMIT.ITEM_STATUS, { itemId: item.id, status: next });

  return (
    <div className="timer-controls" role="group" aria-label="Timer controls">
      <button disabled={!running && item?.status !== "pending"} onClick={() => setStatus(running ? "pending" : "active")}>
        {running ? "Pause" : paused ? "Resume" : "Start"}
      </button>
      <button className="sell" disabled={!canSell} onClick={() => emit(EMIT.SELL, { itemId: item.id })}
        title="Sells this item to the highest bidder">Sold</button>
      <button onClick={() => emit(EMIT.NEXT_ITEM, {})}>Next item</button>
    </div>
  );
}
