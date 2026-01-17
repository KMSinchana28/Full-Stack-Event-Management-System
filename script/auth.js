// auth.js - login/signup/logout
// uses global API and saveAuth/getUser from common.js

// =======================
// SIGNUP
// =======================
async function signupUser(e) {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const role = document.getElementById("role")
    ? document.getElementById("role").value
    : "attendee";

  try {
    const res = await fetch(`${API}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Signup failed");

    // ✅ IMPORTANT FIX:
    // ❌ Do NOT save token
    // ❌ Do NOT auto-login
    // ✅ Redirect to login page

    alert("Signup successful! Please login to continue.");
    window.location.href = "login.html";

  } catch (err) {
    alert(err.message);
  }
}

// =======================
// LOGIN
// =======================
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

    // Save token + user after login (APPROVAL CHECK HAPPENS IN BACKEND)
    saveAuth(data.token, data.user || {});

    if (!data.user) {
      // fetch user profile if backend didn't send it
      const me = await fetch(`${API}/users/me`, {
        headers: getAuthHeaders()
      });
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

// =======================
// LOGOUT
// =======================
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
}
