// details.js - event details, register, unregister, reviews, countdown

async function loadEventDetails() {
  requireLogin();

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  if (!id) {
    alert("Missing event id");
    window.location.href = "index.html";
    return;
  }

  // fetch event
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

  // Fill details
  document.getElementById("event-title").textContent = event.title;
  document.getElementById("event-description").textContent = event.description || "";
  document.getElementById("event-location").textContent = event.location || "";

  const startDate = event.startDate ? new Date(event.startDate) : null;
  const endDate = event.endDate ? new Date(event.endDate) : null;

  document.getElementById("event-time").textContent =
    `${startDate?.toLocaleString()} — ${endDate?.toLocaleString()}`;

  let countdownEl = document.getElementById("event-countdown");
  if (!countdownEl) {
    countdownEl = document.createElement("p");
    countdownEl.id = "event-countdown";
    document.querySelector(".card").appendChild(countdownEl);
  }

  let eventStarted = false;
  if (startDate) {
    const now = new Date();
    eventStarted = now >= startDate;

    if (!eventStarted) {
      startCountdown(startDate, countdownEl);
    } else {
      countdownEl.textContent = "Event started";
    }
  }

  /* -------------------------------
     ROLE-BASED UI VISIBILITY
  --------------------------------*/
  const regBtn = document.getElementById("register-btn");
  const reviewForm = document.getElementById("review-form");

  // ORGANIZER — always hide everything
  if (user?.role === "organizer") {
    hideRegisterAndReview();
  }

  // ATTENDEE
  else if (user?.role === "attendee") {

    // check if attendee is registered
    const regRes = await fetch(`${API}/events/${id}/is-registered`, {
      headers: getAuthHeaders()
    });
    const regData = regRes.ok ? await regRes.json() : { registered: false };

    /* EVENT STARTED RULE ----------------------- */
    if (eventStarted) {
      // no more registering
      regBtn.style.display = "none";

      // allow review ONLY if user is registered and NOT reviewed
      if (regData.registered && !alreadyReviewed) {
        reviewForm.style.display = "";
        reviewForm.onsubmit = (e) => submitReview(e, id);
      } else {
        reviewForm.style.display = "none";
      }
    }

    /* EVENT NOT STARTED ------------------------ */
    else {
      // Show register/unregister
      if (regData.registered) {
        regBtn.textContent = "Unregister";
        regBtn.onclick = () => unregister(id);
        regBtn.style.display = "";
      } else {
        regBtn.textContent = "Register for Event";
        regBtn.onclick = () => register(id);
        regBtn.style.display = "";
      }

      // Show review only if not already reviewed
      if (alreadyReviewed) {
        reviewForm.style.display = "none";
      } else {
        reviewForm.style.display = "";
        reviewForm.onsubmit = (e) => submitReview(e, id);
      }
    }
  }

  // NOT LOGGED IN
  else {
    hideRegisterAndReview();
  }

  await loadAttendees(id);
  renderReviews(reviews);
}

// countdown util
function startCountdown(targetDate, displayEl) {
  function tick() {
    const now = new Date();
    const diff = targetDate - now;
    if (diff <= 0) {
      displayEl.textContent = "Event started";
      clearInterval(timer);
      return;
    }
    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diff % (1000 * 60)) / 1000);

    displayEl.textContent = `Starts in ${d}d ${h}h ${m}m ${s}s`;
  }
  tick();
  const timer = setInterval(tick, 1000);
}

async function loadAttendees(id) {
  const box = document.getElementById("attendee-list");
  box.innerHTML = "Loading...";

  const res = await fetch(`${API}/events/${id}/attendees`, {
    headers: getAuthHeaders()
  });

  if (!res.ok) {
    box.innerHTML = "Could not load attendees";
    return;
  }

  const attendees = await res.json();
  if (!attendees.length) {
    box.innerHTML = "No attendees yet";
    return;
  }

  box.innerHTML = attendees
    .map(a => `<p>${a.user?.name || "Anonymous"}</p>`)
    .join("");
}

function renderReviews(reviews) {
  const box = document.getElementById("review-list");

  if (!reviews || reviews.length === 0) {
    box.innerHTML = "<p>No reviews yet</p>";
    return;
  }

  box.innerHTML = reviews
    .map(r => `
      <div class="card">
        <strong>${r.user?.name || "Anonymous"}</strong>
        — ⭐ ${r.rating}<br>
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

async function unregister(id) {
  if (!confirm("Are you sure you want to cancel your registration?")) return;

  try {
    const res = await fetch(`${API}/events/${id}/register`, {   // <-- FIX HERE
      method: "DELETE",
      headers: getAuthHeaders()
    });

    const data = await res.json();

    if (res.ok) {
      alert("Registration cancelled");
      location.reload();
    } else {
      alert(data.message || "Could not unregister");
    }
  } catch (err) {
    alert("Could not unregister");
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
