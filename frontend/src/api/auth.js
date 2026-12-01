import { request } from "./client.js";

export const signup = (username, email, password) =>
  request("/auth/signup", { method: "POST", body: { username, email, password } });

export const signin = (email, password) =>
  request("/auth/signin", { method: "POST", body: { email, password } });

export const logout = () => request("/auth/logout", { method: "POST" });
