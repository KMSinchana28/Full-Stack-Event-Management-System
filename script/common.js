// common.js - shared helpers
const API = "http://localhost:5000/api";

function saveAuth(token, user) {
  localStorage.setItem("token", token);
  // store user object as JSON. If user is missing/null we still create a placeholder
  try {
    if (user && typeof user === "object") {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      // minimal placeholder (will be refreshed by ensureUser)
      localStorage.setItem("user", JSON.stringify({}));
    }
  } catch (err) {
    console.warn("Could not save user to localStorage", err);
  }
}

function getToken() {
  return localStorage.getItem("token");
}

function getUser() {
  const u = localStorage.getItem("user");
  if (!u) return null;
  try {
    const parsed = JSON.parse(u);
    // if parsed is an empty object (no id, no role) return null to force refresh
    if (!parsed || Object.keys(parsed).length === 0) return null;
    return parsed;
  } catch (err) {
    return null;
  }
}

function getAuthHeaders() {
  const token = getToken();
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function requireLogin() {
  if (!getToken()) {
    // preserve where user tried to go (optional)
    window.location.href = "login.html";
  }
}

/**
 * ensureUser - if local user missing but token present, try to fetch /users/me
 * returns the user object or null
 */
async function ensureUser() {
  const token = getToken();
  let user = getUser();
  if (!token) return null;
  if (user) return user;

  try {
    const res = await fetch(`${API}/users/me`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      console.warn("ensureUser: could not fetch /users/me", res.status);
      return null;
    }
    user = await res.json();
    saveAuth(token, user); // persist user
    return user;
  } catch (err) {
    console.error("ensureUser error", err);
    return null;
  }
}
