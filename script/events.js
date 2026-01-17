let allEvents = [];

/* =========================
   HOME PAGE
   ========================= */
async function loadEvents() {
  const container = document.getElementById("event-list");
  if (!container) return;

  container.innerHTML = "<p class='card'>Loading...</p>";

  try {
    const res = await fetch(`${API}/events`);
    if (!res.ok) throw new Error("Failed");

    allEvents = await res.json();
    renderEvents(allEvents);
  } catch (err) {
    console.error("loadEvents:", err);
    container.innerHTML = "<p class='card'>Could not load events.</p>";
  }
}

function renderEvents(events) {
  const container = document.getElementById("event-list");
  if (!container) return;

  container.innerHTML = "";

  if (!events || events.length === 0) {
    container.innerHTML = "<p class='card'>No upcoming events yet.</p>";
    return;
  }

  events.forEach(ev => {
    container.innerHTML += `
      <div class="event-card">
        <h3>${escapeHtml(ev.title)}</h3>
        <p>${escapeHtml(ev.description || "")}</p>
        <p><strong>${escapeHtml(ev.location || "")}</strong></p>
        <a href="event-details.html?id=${ev._id}">View</a>
      </div>
    `;
  });
}

/* =========================
   SEARCH (FIXED)
   ========================= */
function navSearch() {
  const input = document.getElementById("nav-search");
  if (!input) return;

  const q = input.value.toLowerCase().trim();
  if (!q) {
    renderEvents(allEvents);
    return;
  }

  const filtered = allEvents.filter(ev =>
    (ev.title || "").toLowerCase().includes(q) ||
    (ev.description || "").toLowerCase().includes(q) ||
    (ev.location || "").toLowerCase().includes(q)
  );

  renderEvents(filtered);
}

/* =========================
   CREATE EVENT (ORGANIZER)
   ========================= */
async function createEvent(e) {
  e.preventDefault();

  const payload = {
    title: title.value,
    description: description.value,
    location: location.value,
    startDate: startDate.value,
    endDate: endDate.value,
    capacity: capacity.value
  };

  try {
    const res = await fetch(`${API}/events`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error();

    alert("Event submitted for admin approval");
    window.location.href = "dashboard.html";
  } catch (err) {
    alert("Could not create event");
  }
}

/* =========================
   ORGANIZER DASHBOARD
   ========================= */
async function loadOrganizerEvents() {
  const box = document.getElementById("organizer-events");
  if (!box) return;

  box.innerHTML = "Loading...";

  try {
    const res = await fetch(`${API}/events/my/approved`, {
      headers: getAuthHeaders()
    });

    if (!res.ok) throw new Error();

    const events = await res.json();
    box.innerHTML = "";

    if (events.length === 0) {
      box.innerHTML = "<p class='card'>You haven't created any approved events yet.</p>";
      return;
    }

    events.forEach(ev => {
      box.innerHTML += `
        <div class="event-card">
          <h3>${escapeHtml(ev.title)}</h3>
          <p>${escapeHtml(ev.description || "")}</p>
          <p><strong>${escapeHtml(ev.location || "")}</strong></p>
          <div style="margin-top:10px;">
            <a href="event-details.html?id=${ev._id}">View</a> |
            <a href="update-event.html?id=${ev._id}">Edit</a> |
            <a href="#" onclick="deleteEvent('${ev._id}'); return false;">Delete</a>
          </div>
        </div>
      `;
    });

  } catch (err) {
    console.error("loadOrganizerEvents:", err);
    box.innerHTML = "<p class='card'>Could not load your events.</p>";
  }
}

/* =========================
   DELETE EVENT (FIXED)
   ========================= */
async function deleteEvent(id) {
  if (!confirm("Are you sure you want to delete this event?")) return;

  try {
    const res = await fetch(`${API}/events/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });

    if (!res.ok) throw new Error();

    alert("Event deleted");
    loadOrganizerEvents();
  } catch (err) {
    alert("Could not delete event");
  }
}

/* =========================
   ATTENDEE DASHBOARD
   ========================= */
async function loadMyRegistrations() {
  const box = document.getElementById("my-registered-events");
  if (!box) return;

  box.innerHTML = "Loading...";

  try {
    const res = await fetch(`${API}/users/me/registrations`, {
      headers: getAuthHeaders()
    });

    if (!res.ok) throw new Error();

    const regs = await res.json();
    box.innerHTML = "";

    if (regs.length === 0) {
      box.innerHTML = "<p class='card'>You have not registered to any events yet.</p>";
      return;
    }

    regs.forEach(r => {
      const ev = r.event;
      if (!ev) return;

      box.innerHTML += `
        <div class="event-card">
          <h3>${escapeHtml(ev.title)}</h3>
          <p>${escapeHtml(ev.location || "")}</p>
          <a href="event-details.html?id=${ev._id}">View</a>
        </div>
      `;
    });

  } catch (err) {
    box.innerHTML = "<p class='card'>Could not load registrations.</p>";
  }
}

async function loadAvailableEventsForAttendee() {
  const box = document.getElementById("available-events");
  if (!box) return;

  box.innerHTML = "Loading...";

  try {
    const res = await fetch(`${API}/events`);
    const events = await res.json();

    const regsRes = await fetch(`${API}/users/me/registrations`, {
      headers: getAuthHeaders()
    });
    const regs = regsRes.ok ? await regsRes.json() : [];

    const registeredIds = regs.map(r => r.event?._id).filter(Boolean);
    const available = events.filter(e => !registeredIds.includes(e._id));

    box.innerHTML = "";

    if (available.length === 0) {
      box.innerHTML = "<p class='card'>No new events available.</p>";
      return;
    }

    available.forEach(ev => {
      box.innerHTML += `
        <div class="event-card">
          <h3>${escapeHtml(ev.title)}</h3>
          <p>${escapeHtml(ev.location || "")}</p>
          <a href="event-details.html?id=${ev._id}">View & Register</a>
        </div>
      `;
    });

  } catch {
    box.innerHTML = "<p class='card'>Could not load events.</p>";
  }
}

/* =========================
   DASHBOARD INIT
   ========================= */
async function initDashboard() {
  requireLogin();
  const user = getUser();
  if (!user) return;

  document.getElementById("role").innerText = user.role;

  const organizerPanel = document.getElementById("organizer-panel");
  const attendeePanel = document.getElementById("attendee-panel");

  if (user.role === "organizer") {
    organizerPanel.style.display = "block";
    attendeePanel.style.display = "none";
    loadOrganizerEvents();
  } else {
    attendeePanel.style.display = "block";
    organizerPanel.style.display = "none";
    loadMyRegistrations();
    loadAvailableEventsForAttendee();
  }
}

/* =========================
   HELPERS
   ========================= */
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* =========================
   EXPORTS
   ========================= */
window.initHome = loadEvents;
window.initDashboard = initDashboard;
window.createEvent = createEvent;
window.navSearch = navSearch;
window.deleteEvent = deleteEvent;
