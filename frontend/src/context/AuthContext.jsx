import { createContext, useContext, useEffect, useState } from "react";
import * as authApi from "../api/auth.js";
import { SESSION_EXPIRED, clearSession } from "../api/client.js";

const AuthContext = createContext(null);

function readSession() {
  try {
    const token = localStorage.getItem("accessToken");
    const user = JSON.parse(localStorage.getItem("currentUser"));
    return token && user ? user : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession);

  async function signin(email, password) {
    const data = await authApi.signin(email, password);
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("currentUser", JSON.stringify(data.user));
    setUser(data.user);
  }

  // Signs the app out when the server rejects the session
  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener(SESSION_EXPIRED, expired);
    return () => window.removeEventListener(SESSION_EXPIRED, expired);
  }, []);

  function logout() {
    authApi.logout().catch(() => {});
    clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, signin, signup: authApi.signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
