// script/update-event.js

async function loadEvent() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  const res = await fetch(`${API}/events/${id}`, {
    headers: getAuthHeaders(),
  });

  if (!res.ok) {
    alert("Could not load event");
    return;
  }

  const data = await res.json();
  const ev = data.event;

  document.getElementById("title").value = ev.title || "";
  document.getElementById("description").value = ev.description || "";
  document.getElementById("location").value = ev.location || "";

  if (ev.startDate)
    document.getElementById("startDate").value = new Date(ev.startDate)
      .toISOString()
      .slice(0, 16);

  if (ev.endDate)
    document.getElementById("endDate").value = new Date(ev.endDate)
      .toISOString()
      .slice(0, 16);

  document.getElementById("capacity").value = ev.capacity || "";
}

async function updateEvent(e) {
  e.preventDefault();

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  const payload = {
    title: document.getElementById("title").value,
    description: document.getElementById("description").value,
    location: document.getElementById("location").value,
    startDate: document.getElementById("startDate").value,
    endDate: document.getElementById("endDate").value,
    capacity: Number(document.getElementById("capacity").value)
  };

  const res = await fetch(`${API}/events/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    alert("Event updated!");
    window.location.href = "dashboard.html";
  } else {
    alert("Update failed");
  }
}

function initUpdatePage() {
  requireLogin();

  const user = getUser();
  if (!user || user.role !== "organizer") {
    alert("Only organizers can edit events");
    window.location.href = "dashboard.html";
    return;
  }

  loadEvent();
}
