// script/admin.js

const API = "http://localhost:5000/api";

/* =========================
   LOAD ALL ADMIN DATA
========================= */
async function loadAdminData() {
  const key = document.getElementById("adminKey").value.trim();
  if (!key) {
    alert("Please enter admin key");
    return;
  }

  loadPendingUsers(key);
  loadPendingEvents(key);
}

/* =========================
   LOAD PENDING ORGANIZERS
========================= */
async function loadPendingUsers(key) {
  const box = document.getElementById("pendingUsers");
  box.innerHTML = "Loading...";

  try {
    const res = await fetch(`${API}/admin/users/pending?key=${key}`);
    const users = await res.json();

    if (!res.ok) throw new Error(users.message || "Failed to load users");

    if (users.length === 0) {
      box.innerHTML = "<p>No pending organizers</p>";
      return;
    }

    box.innerHTML = "";

    users.forEach(u => {
      box.innerHTML += `
        <div class="card">
          <p><b>Name:</b> ${u.name}</p>
          <p><b>Email:</b> ${u.email}</p>
          <p><b>Role:</b> ${u.role}</p>
          <p><b>Status:</b> ${u.status}</p>
          <p><b>Joined On:</b> ${new Date(u.createdAt).toLocaleString()}</p>

          <button class="approve"
            onclick="approveUser('${u._id}', '${key}')">
            Approve
          </button>

          <button class="reject"
            onclick="rejectUser('${u._id}', '${key}')">
            Reject
          </button>
        </div>
      `;
    });

  } catch (err) {
    box.innerHTML = `<p style="color:red">${err.message}</p>`;
  }
}

/* =========================
   APPROVE USER
========================= */
async function approveUser(userId, key) {
  if (!confirm("Approve this organizer?")) return;

  const res = await fetch(
    `${API}/admin/users/${userId}/approve?key=${key}`,
    { method: "PUT" }
  );

  const data = await res.json();

  if (!res.ok) {
    alert(data.message || "Approval failed");
    return;
  }

  alert("Organizer approved");
  loadAdminData();
}

/* =========================
   REJECT USER
========================= */
async function rejectUser(userId, key) {
  const reason = prompt("Reason for rejection:");
  if (!reason) return;

  const res = await fetch(
    `${API}/admin/users/${userId}/reject?key=${key}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    }
  );

  const data = await res.json();

  if (!res.ok) {
    alert(data.message || "Rejection failed");
    return;
  }

  alert("Organizer rejected");
  loadAdminData();
}

/* =========================
   LOAD PENDING EVENTS
========================= */
async function loadPendingEvents(key) {
  const box = document.getElementById("pendingEvents");
  box.innerHTML = "Loading...";

  try {
    const res = await fetch(`${API}/admin/events/pending?key=${key}`);
    const events = await res.json();

    if (!res.ok) throw new Error(events.message || "Failed to load events");

    if (events.length === 0) {
      box.innerHTML = "<p>No pending events</p>";
      return;
    }

    box.innerHTML = "";

    events.forEach(e => {
      box.innerHTML += `
        <div class="card">
          <p><b>Title:</b> ${e.title}</p>
          <p><b>Description:</b> ${e.description}</p>
          <p><b>Location:</b> ${e.location}</p>
          <p><b>Capacity:</b> ${e.capacity}</p>
          <p><b>Start:</b> ${new Date(e.startDate).toLocaleString()}</p>
          <p><b>End:</b> ${new Date(e.endDate).toLocaleString()}</p>

          <hr />

          <p><b>Organizer:</b> ${e.organizer.name}</p>
          <p><b>Email:</b> ${e.organizer.email}</p>

          <button class="approve"
            onclick="approveEvent('${e._id}', '${key}')">
            Approve Event
          </button>

          <button class="reject"
            onclick="rejectEvent('${e._id}', '${key}')">
            Reject Event
          </button>
        </div>
      `;
    });

  } catch (err) {
    box.innerHTML = `<p style="color:red">${err.message}</p>`;
  }
}

/* =========================
   APPROVE EVENT
========================= */
async function approveEvent(eventId, key) {
  if (!confirm("Approve this event?")) return;

  const res = await fetch(
    `${API}/admin/events/${eventId}/approve?key=${key}`,
    { method: "PUT" }
  );

  const data = await res.json();

  if (!res.ok) {
    alert(data.message || "Event approval failed");
    return;
  }

  alert("Event approved");
  loadAdminData();
}

/* =========================
   REJECT EVENT
========================= */
async function rejectEvent(eventId, key) {
  const reason = prompt("Reason for event rejection:");
  if (!reason) return;

  const res = await fetch(
    `${API}/admin/events/${eventId}/reject?key=${key}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    }
  );

  const data = await res.json();

  if (!res.ok) {
    alert(data.message || "Event rejection failed");
    return;
  }

  alert("Event rejected");
  loadAdminData();
}
