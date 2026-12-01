import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import Field from "../components/Field.jsx";
import { LIMITS, usernameError, emailError, passwordError } from "../utils/validation.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function SignUp() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState([]);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const [username, email, password, confirm] =
      ["username", "email", "password", "confirm"].map((k) => form.get(k).trim());

    // Marks the fields that need attention and moves focus to the first one
    const formElement = event.currentTarget;
    const fail = (names, text) => {
      setInvalid(names);
      formElement.elements[names[0]].focus();
      setMessage(text);
    };
    const empty = Object.entries({ username, email, password, confirm }).filter(([, value]) => !value).map(([name]) => name);
    if (empty.length) return fail(empty, "Please fill in all fields.");
    if (usernameError(username)) return fail(["username"], usernameError(username));
    if (emailError(email)) return fail(["email"], emailError(email));
    if (passwordError(password)) return fail(["password"], passwordError(password));
    if (password !== confirm) return fail(["confirm"], "Passwords do not match.");

    setInvalid([]);
    setBusy(true);
    try {
      await signup(username, email, password);
      navigate("/signin");
    } catch (error) {
      setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout variant="signup" title="Create account" subtitle="Few steps away from" accent="Bidding"
      footer={<p>I already have an account .... <Link to="/signin">login</Link></p>}>
      <form onSubmit={submit} onInput={(e) => setInvalid(invalid.filter((n) => n !== e.target.name))} noValidate>
        <Field label="Name" name="username" autoComplete="name" maxLength={LIMITS.usernameMax} placeholder="What should we call you?"
          invalid={invalid.includes("username")} />
        <Field label="Email" name="email" type="email" autoComplete="email" maxLength={LIMITS.emailMax} placeholder="you@example.com"
          invalid={invalid.includes("email")} />
        <Field label="Password" name="password" type="password" autoComplete="new-password"
          hint={`At least ${LIMITS.passwordMin} characters`} maxLength={72} invalid={invalid.includes("password")} />
        <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password"
          invalid={invalid.includes("confirm")} />
        <p className="message" role="alert">{message}</p>
        <button className="auth-submit" disabled={busy} aria-busy={busy}>
          {busy ? "Creating account..." : "Create account +"}
        </button>
        <p className="terms">By creating an account, you agree to our terms and privacy policy.</p>
      </form>
    </AuthLayout>
  );
}
