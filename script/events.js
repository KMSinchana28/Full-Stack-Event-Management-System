
let allEvents = [];  // cached events for search
let dashboardAutoRefreshTimer = null;

/* ---------- Home: load + render + navbar search ---------- */
async function loadEvents() {
  const container = document.getElementById("event-list");
  if (container) container.innerHTML = "<p class='card'>Loading...</p>";

  try {
    const res = await fetch(`${API}/events`);
    if (!res.ok) throw new Error("Could not fetch events");
    allEvents = await res.json();
    renderEvents(allEvents);
  } catch (err) {
    console.error("loadEvents:", err);
    if (container) container.innerHTML = "<p class='card'>Could not load events.</p>";
  }
}

function renderEvents(events) {
  const container = document.getElementById("event-list");
  if (!container) return;
  container.innerHTML = "";

  if (!events || events.length === 0) {
    container.innerHTML = '<p class="card">No upcoming events yet.</p>';
    return;
  }

  events.forEach(ev => {
    const div = document.createElement("div");
    div.className = "event-card";
    div.innerHTML = `
      <h3>${escapeHtml(ev.title)}</h3>
      <p>${escapeHtml((ev.description || "").slice(0,140))}</p>
      <p><strong>${escapeHtml(ev.location || "")}</strong></p>
      <div style="margin-top:8px;">
        <a href="event-details.html?id=${ev._id}">View Details</a>
      </div>
    `;
    container.appendChild(div);
  });
}

function navSearch() {
  const q = (document.getElementById("nav-search")?.value || "").trim().toLowerCase();
  if (!q) return renderEvents(allEvents);
  const filtered = allEvents.filter(ev =>
    (ev.title || "").toLowerCase().includes(q) ||
    (ev.description || "").toLowerCase().includes(q) ||
    (ev.location || "").toLowerCase().includes(q)
  );
  renderEvents(filtered);
}

/* ---------- Create event (create-event.html) ---------- */
async function createEvent(e) {
  if (e && e.preventDefault) e.preventDefault();

  try {
    const payload = {
      title: document.getElementById("title").value,
      description: document.getElementById("description").value,
      location: document.getElementById("location").value,
      startDate: document.getElementById("startDate").value,
      endDate: document.getElementById("endDate").value,
      capacity: Number(document.getElementById("capacity").value) || undefined
    };

    const res = await fetch(`${API}/events`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Create failed");
    alert("Event created");
    window.location.href = "dashboard.html";
  } catch (err) {
    alert(err.message || "Could not create event");
  }
}

/* ---------- Update event (update-event.html) ---------- */
async function loadEventForEdit() {
  requireLogin();
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  if (!id) {
    alert("Missing event id");
    window.location.href = "dashboard.html";
    return;
  }

  try {
    const res = await fetch(`${API}/events/${id}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error("Could not load event");
    const data = await res.json();
    const ev = data.event || data; // older endpoints may return event directly
    document.getElementById("title").value = ev.title || "";
    document.getElementById("description").value = ev.description || "";
    document.getElementById("location").value = ev.location || "";
    if (ev.startDate) document.getElementById("startDate").value = new Date(ev.startDate).toISOString().slice(0,16);
    if (ev.endDate) document.getElementById("endDate").value = new Date(ev.endDate).toISOString().slice(0,16);
    document.getElementById("capacity").value = ev.capacity || "";
  } catch (err) {
    alert(err.message || "Could not load event");
    window.location.href = "dashboard.html";
  }
}

async function updateEvent(e) {
  if (e && e.preventDefault) e.preventDefault();

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  if (!id) return alert("Missing event id");

  try {
    const payload = {
      title: document.getElementById("title").value,
      description: document.getElementById("description").value,
      location: document.getElementById("location").value,
      startDate: document.getElementById("startDate").value,
      endDate: document.getElementById("endDate").value,
      capacity: Number(document.getElementById("capacity").value) || undefined
    };

    const res = await fetch(`${API}/events/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Update failed");
    alert("Event updated");
    window.location.href = "dashboard.html";
  } catch (err) {
    alert(err.message || "Could not update event");
  }
}

/* ---------- Delete event ---------- */
async function deleteEvent(id) {
  if (!confirm("Are you sure you want to delete this event?")) return;
  try {
    const res = await fetch(`${API}/events/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Delete failed");
    alert("Deleted successfully");
    // refresh dashboard lists
    const user = getUser();
    if (user?.role === "organizer") loadOrganizerEvents();
    else {
      loadMyRegistrations();
      loadAvailableEventsForAttendee();
    }
  } catch (err) {
    alert(err.message || "Could not delete event");
  }
}

/* ---------- Attendees + Registrations ---------- */
async function loadAttendees(eventId, targetElementId = "attendee-list") {
  const box = document.getElementById(targetElementId);
  if (!box) return;
  box.innerHTML = "Loading...";
  try {
    const res = await fetch(`${API}/events/${eventId}/attendees`);
    if (!res.ok) throw new Error("Could not load attendees");
    const list = await res.json();
    if (!list || list.length === 0) {
      box.innerHTML = "No attendees yet";
      return;
    }
    box.innerHTML = list.map(a => `<p>${escapeHtml(a.user?.name || "Anonymous")}</p>`).join("");
  } catch (err) {
    console.error("loadAttendees:", err);
    box.innerHTML = "Could not load attendees";
  }
}

async function register(id) {
  try {
    const res = await fetch(`${API}/events/${id}/register`, {
      method: "POST",
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Could not register");
    alert("Registered!");
    location.reload();
  } catch (err) {
    alert(err.message || "Could not register");
  }
}

/* ---------- Dashboard: organizer & attendee views ---------- */
async function loadOrganizerEvents() {
  const box = document.getElementById("organizer-events");
  if (!box) return;
  box.innerHTML = "Loading...";
  try {
    const res = await fetch(`${API}/users/me/events`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error("Unauthorized or server error");
    const events = await res.json();
    box.innerHTML = "";
    if (!events || events.length === 0) {
      box.innerHTML = "<p class='card'>You haven't created any events yet.</p>";
      return;
    }
    events.forEach(ev => {
      const div = document.createElement("div");
      div.className = "event-card";
      div.innerHTML = `
        <h3>${escapeHtml(ev.title)}</h3>
        <p>${escapeHtml((ev.description||"").slice(0,160))}</p>
        <p><strong>${escapeHtml(ev.location || "")}</strong></p>
        <div style="margin-top:10px;">
          <a href="event-details.html?id=${ev._id}">View</a>
          &nbsp;|&nbsp;
          <a href="update-event.html?id=${ev._id}">Edit</a>
          &nbsp;|&nbsp;
          <a href="#" onclick="deleteEvent('${ev._id}')">Delete</a>
        </div>
      `;
      box.appendChild(div);
    });
  } catch (err) {
    console.error("loadOrganizerEvents:", err);
    box.innerHTML = "<p class='card'>Could not load your events.</p>";
  }
}

async function loadMyRegistrations() {
  const box = document.getElementById("my-registered-events");
  if (!box) return;
  box.innerHTML = "Loading...";
  try {
    const res = await fetch(`${API}/users/me/registrations`, { headers: getAuthHeaders() });
    if (!res.ok) {
      box.innerHTML = "<p class='card'>Could not load your registrations.</p>";
      return;
    }
    const regs = await res.json();
    if (!regs || regs.length === 0) {
      box.innerHTML = "<p class='card'>You have not registered to any events yet.</p>";
      return;
    }
    box.innerHTML = "";
    regs.forEach(r => {
      const ev = r.event;
      if (!ev) return;
      const div = document.createElement("div");
      div.className = "event-card";
      div.innerHTML = `
        <h3>${escapeHtml(ev.title)}</h3>
        <p>${escapeHtml((ev.description||"").slice(0,140))}</p>
        <p><strong>${escapeHtml(ev.location || "")}</strong></p>
        <div style="margin-top:10px;"><a href="event-details.html?id=${ev._id}">View</a></div>
      `;
      box.appendChild(div);
    });
  } catch (err) {
    console.error("loadMyRegistrations:", err);
    box.innerHTML = "<p class='card'>Could not load your registrations.</p>";
  }
}

async function loadAvailableEventsForAttendee() {
  const box = document.getElementById("available-events");
  if (!box) return;
  box.innerHTML = "Loading...";
  try {
    const res = await fetch(`${API}/events`);
    if (!res.ok) throw new Error("Could not fetch events");
    const events = await res.json();

    const regsRes = await fetch(`${API}/users/me/registrations`, { headers: getAuthHeaders() });
    const regs = regsRes.ok ? await regsRes.json() : [];
    const registeredEventIds = regs.map(r => r.event?._id).filter(Boolean);

    const available = events.filter(e => !registeredEventIds.includes(e._id));
    box.innerHTML = "";
    if (available.length === 0) {
      box.innerHTML = "<p class='card'>No new events available.</p>";
      return;
    }

    available.forEach(ev => {
      const div = document.createElement("div");
      div.className = "event-card";
      div.innerHTML = `
        <h3>${escapeHtml(ev.title)}</h3>
        <p>${escapeHtml((ev.description||"").slice(0,140))}</p>
        <p><strong>${escapeHtml(ev.location || "")}</strong></p>
        <div style="margin-top:10px;"><a href="event-details.html?id=${ev._id}">View & Register</a></div>
      `;
      box.appendChild(div);
    });
  } catch (err) {
    console.error("loadAvailableEventsForAttendee:", err);
    box.innerHTML = "<p class='card'>Could not load available events.</p>";
  }
}

/* ---------- Init Dashboard with auto-refresh ---------- */
function initDashboardAutoRefresh() {
  if (dashboardAutoRefreshTimer) clearInterval(dashboardAutoRefreshTimer);
  dashboardAutoRefreshTimer = setInterval(async () => {
    const user = getUser();
    if (!user) return;
    if (user.role === "organizer") await loadOrganizerEvents();
    else {
      await loadMyRegistrations();
      await loadAvailableEventsForAttendee();
    }
  }, 30000); // every 30s
}

/* ---------- Public init functions to call on pages ---------- */
async function initHome() {
  await loadEvents();
  // attach live-search on navbar input (if present)
  const navInput = document.getElementById("nav-search");
  if (navInput) {
    navInput.removeEventListener("input", navSearch);
    navInput.addEventListener("input", navSearch);
  }
}

async function initDashboard() {
  // ensure user is logged in
  requireLogin();
  const user = getUser();
  if (!user) return;

  // show the create-event link if organizer (if element exists)
  const createLink = document.getElementById("createLink");
  if (createLink) createLink.style.display = (user.role === "organizer") ? "inline" : "none";

  // show appropriate panels
  const organizerPanel = document.getElementById("organizer-panel");
  const attendeePanel = document.getElementById("attendee-panel");
  if (organizerPanel) organizerPanel.style.display = (user.role === "organizer") ? "block" : "none";
  if (attendeePanel) attendeePanel.style.display = (user.role === "attendee") ? "block" : "none";

  // set role text
  const roleEl = document.getElementById("role");
  if (roleEl) roleEl.innerText = user.role;

  // load data
  if (user.role === "organizer") await loadOrganizerEvents();
  else {
    await loadMyRegistrations();
    await loadAvailableEventsForAttendee();
  }

  initDashboardAutoRefresh();
}

/* ---------- small helpers ---------- */
function truncate(str, n) {
  if (!str) return "";
  return str.length > n ? str.slice(0, n - 1) + "…" : str;
}
function escapeHtml(unsafe) {
  if (unsafe === undefined || unsafe === null) return "";
  return String(unsafe)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* ---------- Safety: fallback logout if auth.js not included ---------- */
if (typeof window.logout !== "function") {
  window.logout = function () {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
  };
}

/* ---------- Export commonly used functions to global scope (so inline handlers work) ---------- */
window.loadEvents = loadEvents;
window.initHome = initHome;
window.initDashboard = initDashboard;
window.createEvent = createEvent;
window.updateEvent = updateEvent;
window.loadEventForEdit = loadEventForEdit;
window.deleteEvent = deleteEvent;
window.loadOrganizerEvents = loadOrganizerEvents;
window.loadMyRegistrations = loadMyRegistrations;
window.loadAvailableEventsForAttendee = loadAvailableEventsForAttendee;
window.register = register;
window.loadAttendees = loadAttendees;
window.navSearch = navSearch;
