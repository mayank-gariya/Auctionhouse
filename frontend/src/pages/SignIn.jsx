import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import Field from "../components/Field.jsx";
import { emailError } from "../utils/validation.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function SignIn() {
  const { signin } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState([]);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = form.get("email").trim();
    const password = form.get("password").trim();
    const empty = Object.entries({ email, password }).filter(([, value]) => !value).map(([name]) => name);
    setInvalid(empty);
    if (empty.length) {
      event.currentTarget.elements[empty[0]].focus();
      return setMessage("Please fill in all fields.");
    }

    if (emailError(email)) {
      setInvalid(["email"]);
      return setMessage(emailError(email));
    }

    setBusy(true);
    try {
      await signin(email, password);
      navigate("/");
    } catch (error) {
      setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout variant="signin" title="Sign in" subtitle="The next bid could be" accent="yours"
      footer={<p>New here? <Link to="/signup">create account</Link></p>}>
      <form onSubmit={submit} onInput={(e) => setInvalid(invalid.filter((n) => n !== e.target.name))} noValidate>
        <Field label="Email" name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com"
          invalid={invalid.includes("email")} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" maxLength={200}
          placeholder="Your password" invalid={invalid.includes("password")} />
        <p className="message" role="alert">{message}</p>
        <button className="auth-submit" disabled={busy} aria-busy={busy}>{busy ? "Signing in..." : "Sign in →"}</button>
      </form>
    </AuthLayout>
  );
}
