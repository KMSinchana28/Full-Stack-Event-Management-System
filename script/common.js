// common.js - shared helpers
const API = "http://localhost:5000/api";

function saveAuth(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

function getToken() {
  return localStorage.getItem("token");
}

function getUser() {
  const u = localStorage.getItem("user");
  if (!u) return null;
  try { return JSON.parse(u); } catch { return null; }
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
