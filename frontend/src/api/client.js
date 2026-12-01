export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const SESSION_EXPIRED = "auction:session-expired";

export function clearSession() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("currentUser");
}

let refreshing = null;

// Gets a new access token using the httpOnly refresh cookie; parallel callers share one request
export function refreshSession() {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" })
    .then(async (response) => {
      if (response.ok) {
        localStorage.setItem("accessToken", (await response.json()).accessToken);
        return true;
      }
      if (response.status === 401 || response.status === 403) {
        clearSession();
        window.dispatchEvent(new Event(SESSION_EXPIRED));
      }
      return false;
    })
    .catch(() => false)
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function request(path, { method = "GET", body } = {}, retry = true) {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem("accessToken");
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${path}`, {
    method,
    headers,
    credentials: "same-origin",
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new ApiError("Cannot reach the server.");
  });

  // An expired access token is renewed once, then the request is repeated
  if (response.status === 401 && retry && !path.startsWith("/auth/") && (await refreshSession())) {
    return request(path, { method, body }, false);
  }

  // Proxy and server crashes may return a non-JSON body
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.error || "Something went wrong.", response.status);
  }
  return data;
}
