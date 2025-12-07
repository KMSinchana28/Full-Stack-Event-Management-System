// auth.js - login/signup/logout
// uses global API and saveAuth/getUser from common.js

async function signupUser(e) {
  e.preventDefault();
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const role = document.getElementById("role") ? document.getElementById("role").value : "attendee";

  try {
    const res = await fetch(`${API}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Signup failed");

    // server should return token and user; if user missing, fetch /users/me
    saveAuth(data.token, data.user || {});
    if (!data.user) {
      // try to populate user
      const me = await fetch(`${API}/users/me`, { headers: getAuthHeaders() });
      if (me.ok) {
        const userObj = await me.json();
        saveAuth(data.token, userObj);
      }
    }

    window.location.href = "dashboard.html";
  } catch (err) {
    alert(err.message);
  }
}

async function loginUser(e) {
  e.preventDefault();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    const res = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Login failed");

    saveAuth(data.token, data.user || {});
    if (!data.user) {
      // fetch and persist the user profile if server didn't return it
      const me = await fetch(`${API}/users/me`, { headers: getAuthHeaders() });
      if (me.ok) {
        const userObj = await me.json();
        saveAuth(data.token, userObj);
      }
    }

    window.location.href = "dashboard.html";
  } catch (err) {
    alert(err.message);
  }
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
}
