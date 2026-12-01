import { useEffect, useState } from "react";

// Older method, for browsers or frames that block the Clipboard API
function copyWithSelection(text) {
  const area = document.createElement("textarea");
  area.value = text;
  document.body.append(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  return ok;
}

export default function CopyId({ id, onError }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
    } catch {
      if (copyWithSelection(id)) setCopied(true);
      else onError("Couldn't copy. Select the ID and copy it manually.");
    }
  }

  return (
    <div className="room-id">
      <code>ID: {id}</code>
      <button type="button" onClick={copy} aria-label="Copy room ID" title={copied ? "Copied" : "Copy room ID"}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {copied ? <path d="M5 13l4 4L19 7" /> : (
            <>
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15H4V5a1 1 0 011-1h10v1" />
            </>
          )}
        </svg>
      </button>
      <span role="status">{copied ? "Copied" : ""}</span>
    </div>
  );
}
