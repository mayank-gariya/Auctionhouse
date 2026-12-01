import { useEffect, useState } from "react";
import { EMIT } from "../socket/events.js";

const PRESETS = [15, 30, 60, 120];

export default function TimerSetting({ duration, running, emit }) {
  const [value, setValue] = useState(duration);
  const apply = (seconds) => emit(EMIT.SET_DURATION, { seconds });

  useEffect(() => setValue(duration), [duration]);

  return (
    <fieldset className="timer-setting" disabled={running}>
      <legend>Timer length: {duration}s</legend>
      <div>
        {PRESETS.map((seconds) => (
          <button type="button" key={seconds} aria-pressed={seconds === duration} onClick={() => apply(seconds)}>
            {seconds}s
          </button>
        ))}
      </div>
      <form noValidate onSubmit={(e) => { e.preventDefault(); apply(Number(value)); }}>
        <input type="number" min="10" max="300" value={value} onChange={(e) => setValue(e.target.value)}
          aria-label="Custom timer length in seconds" />
        <button>Set</button>
      </form>
      <small>{running ? "Pause or finish the item to change this." : "10 to 300 seconds, for the next fresh start."}</small>
    </fieldset>
  );
}
