import axios from "axios";
import { API_BASE_URL } from "../lib/api";

export const TOKEN_KEY = "adminToken";

// One axios instance per session. Any 401 ends the session.
export function createAdminApi(token, onUnauthorized) {
  const api = axios.create({
    baseURL: `${API_BASE_URL}/admin`,
    timeout: 30000,
    headers: { Authorization: `Bearer ${token}` },
  });
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) onUnauthorized();
      return Promise.reject(error);
    }
  );
  return api;
}

export const errorMessage = (error, fallback) =>
  error?.response?.data?.message || (error?.code === "ECONNABORTED" ? "The server took too long to respond. Please try again." : fallback);

// Reads the JWT payload for display and expiry only; the server still verifies it.
export function tokenPayload(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), "=")));
  } catch {
    return null;
  }
}

export function storedToken() {
  let token = "";
  try {
    token = localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
  const exp = tokenPayload(token)?.exp;
  if (!token || (exp && exp * 1000 <= Date.now())) {
    clearStoredToken();
    return "";
  }
  return token;
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("admin");
  } catch {
    /* Storage may be disabled. */
  }
}
