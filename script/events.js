// events.js - listing, create, dashboard
// Uses API and getAuthHeaders/getUser/saveAuth from common.js

async function loadEvents() {
  try {
    const res = await fetch(`${API}/events`);
    if (!res.ok) throw new Error("Could not fetch events");
    const events = await res.json();
    const container = document.getElementById("event-list");
    if (!container) return;
    container.innerHTML = "";
    if (events.length === 0) {
      container.innerHTML = '<p class="card">No upcoming events yet.</p>';
      return;
    }

    const user = getUser();

    events.forEach(ev => {
      const div = document.createElement("div");
      div.className = "event-card";
      div.innerHTML = `
        <h3>${escapeHtml(ev.title)}</h3>
        <p>${escapeHtml(truncate(ev.description, 140))}</p>
        <p><strong>${escapeHtml(ev.location || "")}</strong></p>
        <a href="event-details.html?id=${ev._id}">View Details</a>
      `;
      container.appendChild(div);
    });
  } catch (err) {
    console.error(err);
  }
}

async function deleteEvent(id) {
  if (!confirm("Are you sure you want to delete this event?")) return;

  const res = await fetch(`${API}/events/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  const data = await res.json();

  if (res.ok) {
    alert("Deleted successfully");
    location.reload();
  } else {
    alert(data.message || "Could not delete event");
  }
}

async function createEvent(e) {
  e.preventDefault();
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
    alert(err.message);
  }
}

async function loadOrganizerEvents() {
  try {
    const res = await fetch(`${API}/users/me/events`, { headers: getAuthHeaders() });
    if (!res.ok) {
      // maybe token expired or unauthorized
      console.error("Organizer events fetch error:", res.status);
      return;
    }
    const events = await res.json();
    const box = document.getElementById("organizer-events");
    box.innerHTML = "";
    if (events.length === 0) {
      box.innerHTML = "<p class='card'>You haven't created any events yet.</p>";
      return;
    }
    events.forEach(ev => {
      const div = document.createElement("div");
      div.className = "event-card";
      div.innerHTML = `
        <h3>${escapeHtml(ev.title)}</h3>
        <p>${escapeHtml(truncate(ev.description,200))}</p>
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
    console.error(err);
  }
}

// navigate to update page with id in query
function openEditEvent(id) {
  window.location.href = `update-event.html?id=${id}`;
}

async function updateEvent(e) {
  e.preventDefault();
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) return alert('Missing event id');

  try {
    const payload = {
      title: document.getElementById('title').value,
      description: document.getElementById('description').value,
      location: document.getElementById('location').value,
      startDate: document.getElementById('startDate').value,
      endDate: document.getElementById('endDate').value,
      capacity: Number(document.getElementById('capacity').value) || undefined
    };

    const res = await fetch(`${API}/events/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Update failed');

    alert('Event updated');
    window.location.href = 'dashboard.html';
  } catch (err) {
    alert(err.message);
  }
}

async function loadMyRegistrations() {
  try {
    const res = await fetch(`${API}/users/me/registrations`, { headers: getAuthHeaders() });
    if (!res.ok) return;
    const regs = await res.json();
    const box = document.getElementById("my-registered-events");
    box.innerHTML = "";
    if (!regs || regs.length === 0) {
      box.innerHTML = "<p class='card'>You have not registered to any events yet.</p>";
      return;
    }
    regs.forEach(r => {
      const ev = r.event;
      if (!ev) return; // skip deleted events
      const div = document.createElement("div");
      div.className = "event-card";
      div.innerHTML = `
        <h3>${escapeHtml(ev.title)}</h3>
        <p>${escapeHtml(truncate(ev.description,140))}</p>
        <p><strong>${escapeHtml(ev.location || "")}</strong></p>
        <div style="margin-top:10px;"><a href="event-details.html?id=${ev._id}">View</a></div>
      `;
      box.appendChild(div);
    });
  } catch (err) {
    console.error(err);
  }
}

// New: show all available events to attendee in dashboard (so registration is discoverable)
async function loadAvailableEventsForAttendee() {
  try {
    const res = await fetch(`${API}/events`);
    if (!res.ok) return;
    const events = await res.json();

    // fetch user's registrations to hide registered events
    const regsRes = await fetch(`${API}/users/me/registrations`, { headers: getAuthHeaders() });
    const regs = regsRes.ok ? await regsRes.json() : [];
    const registeredEventIds = regs.map(r => r.event ? r.event._id : null);

    const box = document.getElementById("available-events");
    box.innerHTML = "";
    const available = events.filter(e => !registeredEventIds.includes(e._id));
    if (available.length === 0) {
      box.innerHTML = "<p class='card'>No new events available.</p>";
      return;
    }

    available.forEach(ev => {
      const div = document.createElement("div");
      div.className = "event-card";
      div.innerHTML = `
        <h3>${escapeHtml(ev.title)}</h3>
        <p>${escapeHtml(truncate(ev.description,140))}</p>
        <p><strong>${escapeHtml(ev.location || "")}</strong></p>
        <div style="margin-top:10px;">
          <a href="event-details.html?id=${ev._id}">View & Register</a>
        </div>
      `;
      box.appendChild(div);
    });

  } catch (err) {
    console.error(err);
  }
}

/* helpers */
function truncate(str, n) {
  if (!str) return "";
  return str.length > n ? str.slice(0,n-1) + "…" : str;
}
function escapeHtml(unsafe) {
  if (unsafe === undefined || unsafe === null) return "";
  return String(unsafe)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
