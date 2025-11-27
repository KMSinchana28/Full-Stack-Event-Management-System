async function loadEventDetails() {
  requireLogin();

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  if (!id) {
    alert("Missing event id");
    window.location.href = "index.html";
    return;
  }

  // fetch event (auth header required to detect user)
  const res = await fetch(`${API}/events/${id}`, {
    headers: getAuthHeaders()
  });

  if (!res.ok) {
    alert("Could not load this event");
    window.location.href = "index.html";
    return;
  }

  const data = await res.json();
  const { event, reviews, alreadyReviewed } = data;
  const user = getUser();

  // Fill event info
  document.getElementById("event-title").textContent = event.title;
  document.getElementById("event-description").textContent = event.description || "";
  document.getElementById("event-location").textContent = event.location || "";
  const start = event.startDate ? new Date(event.startDate).toLocaleString() : "";
  const end = event.endDate ? new Date(event.endDate).toLocaleString() : "";
  document.getElementById("event-time").textContent = `${start} — ${end}`;

  // If organizer, hide register + review
  if (user?.role === "organizer") {
    hideRegisterAndReview();
  } else if (user?.role === "attendee") {
    // check registered via API endpoint (safer)
    const regRes = await fetch(`${API}/events/${id}/is-registered`, { headers: getAuthHeaders() });
    const regData = regRes.ok ? await regRes.json() : { registered: false };

    if (regData.registered) {
      document.getElementById("register-btn").style.display = "none";
    } else {
      document.getElementById("register-btn").onclick = () => register(id);
    }

    if (alreadyReviewed) {
      document.getElementById("review-form").style.display = "none";
    } else {
      document.getElementById("review-form").onsubmit = (e) => submitReview(e, id);
    }
  } else {
    // not logged in
    hideRegisterAndReview();
  }

  await loadAttendees(id);
  renderReviews(reviews);
}

async function loadAttendees(id) {
  const box = document.getElementById("attendee-list");
  box.innerHTML = "Loading...";

  const res = await fetch(`${API}/events/${id}/attendees`, { headers: getAuthHeaders() });
  if (!res.ok) {
    box.innerHTML = "Could not load attendees";
    return;
  }
  const attendees = await res.json();

  if (!attendees.length) {
    box.innerHTML = "No attendees yet";
    return;
  }

  box.innerHTML = attendees.map(a => `<p>${a.user?.name || "Anonymous"}</p>`).join("");
}

function renderReviews(reviews) {
  const box = document.getElementById("review-list");
  if (!reviews || reviews.length === 0) {
    box.innerHTML = "<p>No reviews yet</p>";
    return;
  }

  box.innerHTML = reviews.map(r => `
    <div class="card">
      <strong>${r.user?.name || "Anonymous"}</strong> — ⭐ ${r.rating}<br>
      ${r.comment}
    </div>
  `).join("");
}

async function submitReview(e, id) {
  e.preventDefault();
  const payload = {
    rating: document.getElementById("rating").value,
    comment: document.getElementById("comment").value
  };

  const res = await fetch(`${API}/events/${id}/review`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  if (res.ok) {
    alert("Review added!");
    location.reload();
  } else {
    alert(data.message || "Could not submit review");
  }
}

async function register(id) {
  const res = await fetch(`${API}/events/${id}/register`, {
    method: "POST",
    headers: getAuthHeaders()
  });
  const data = await res.json();
  if (res.ok) {
    alert("Registered!");
    location.reload();
  } else {
    alert(data.message || "Could not register");
  }
}

function hideRegisterAndReview() {
  const reg = document.getElementById("register-btn");
  const form = document.getElementById("review-form");
  const title = document.getElementById("reviews-title");
  if (reg) reg.style.display = "none";
  if (form) form.style.display = "none";
  if (title) title.style.display = "none";
}

loadEventDetails();
