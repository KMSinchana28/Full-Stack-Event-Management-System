async function loadEventDetails() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  const res = await fetch(`${API}/events/${id}`);
  const data = await res.json();

  const { event, reviews } = data;

  // Fill event details
  document.getElementById("event-title").innerHTML = event.title;
  document.getElementById("event-description").innerHTML = event.description;
  document.getElementById("event-location").innerHTML = event.location;

  const start = new Date(event.startDate).toLocaleString();
  const end = new Date(event.endDate).toLocaleString();
  document.getElementById("event-time").innerHTML = `${start} — ${end}`;

  // Hide register + review for organizers
  const user = getUser();
  if (user?.role === "organizer") {
    document.getElementById("register-btn").style.display = "none";
    document.getElementById("review-form").style.display = "none";
  }

  // Load attendees
  loadAttendees(id);

  // Load reviews
  renderReviews(reviews);

  // Register button
  document.getElementById("register-btn").onclick = () => register(id);

  // Review submit
  document.getElementById("review-form").onsubmit = (e) => submitReview(e, id);
}

async function loadAttendees(id) {
  const res = await fetch(`${API}/users/me/registrations`, { headers: getAuthHeaders() });
  const regs = await res.json();

  const eventRegs = regs.filter(r => r.event._id === id);

  const box = document.getElementById("attendee-list");

  if (eventRegs.length === 0) {
    box.innerHTML = "No attendees yet";
    return;
  }

  box.innerHTML = eventRegs
    .map(r => `<p>${r.user?.name || "Anonymous"}</p>`)
    .join("");
}

function renderReviews(reviews) {
  const box = document.getElementById("review-list");
  if (!reviews.length) {
    box.innerHTML = "<p>No reviews yet</p>";
    return;
  }
  box.innerHTML = reviews
    .map(r => `
      <div class="card">
        <strong>${r.user.name}</strong> — ⭐ ${r.rating}<br>
        ${r.comment}
      </div>
    `)
    .join("");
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

  if (res.ok) {
    alert("Review added!");
    location.reload();
  }
}

async function register(id) {
  const res = await fetch(`${API}/events/${id}/register`, {
    method: "POST",
    headers: getAuthHeaders()
  });

  if (res.ok) {
    alert("Registered!");
    location.reload();
  }
}

loadEventDetails();
