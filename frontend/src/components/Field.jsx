import { useState } from "react";

export default function Field({ label, name, type = "text", hint, invalid, ...rest }) {
  const [visible, setVisible] = useState(false);
  const secret = type === "password";

  return (
    <div className={invalid ? "field invalid" : "field"}>
      <label htmlFor={name}>{label}</label>
      <div>
        <input id={name} name={name} type={secret && visible ? "text" : type} aria-invalid={invalid || undefined}
          aria-describedby={hint ? `${name}-hint` : undefined} {...rest} />
        {secret && (
          <button type="button" onClick={() => setVisible(!visible)} aria-pressed={visible}
            aria-label={`Show ${label.toLowerCase()}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
              {!visible && <path d="M4 20L20 4" />}
            </svg>
          </button>
        )}
      </div>
      {hint && <small id={`${name}-hint`}>{hint}</small>}
    </div>
  );
}
