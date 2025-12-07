// event-details.js (FINAL VERSION - REVIEW ONLY AFTER EVENT ENDS)

document.addEventListener("DOMContentLoaded", initEventDetails);

async function initEventDetails() {
    const params = new URLSearchParams(window.location.search);
    const eventId = params.get("id");
    if (!eventId) return alert("Event ID missing");

    await ensureUser();
    const user = getUser();

    // Fetch event + reviews in ONE API call
    const eventData = await fetchEvent(eventId);
    const ev = eventData.event;

    // Render event details
    renderEvent(ev);
    startCountdown(ev.startDate);

    // Register/unregister setup
    await setupRegisterButton(ev, user);

    // Attendees list
    await loadAttendees(eventId);

    // Display reviews
    renderReviews(eventData.reviews);

    // -------- REVIEW LOGIC (Option B: only after event ends) --------
    const eventEnded = new Date() >= new Date(ev.endDate);
    const alreadyReviewed = eventData.alreadyReviewed;

    const reviewSection = document.getElementById("review-section");

    if (user.role === "organizer") {
        reviewSection.style.display = "none";
    }
    else if (!eventEnded) {
        // Hide before event ends
        reviewSection.style.display = "none";
    }
    else if (alreadyReviewed) {
        // Hide if attendee already reviewed
        reviewSection.style.display = "none";
    }
    else {
        // Show only if event ended + attendee has NOT reviewed
        reviewSection.style.display = "block";
    }
}

/*----------------------------------------------------
    FETCH EVENT (single call)
----------------------------------------------------*/
async function fetchEvent(id) {
    const res = await fetch(`${API}/events/${id}`, {
        headers: getAuthHeaders()
    });
    return await res.json();
}

/*----------------------------------------------------
    SHOW EVENT DETAILS
----------------------------------------------------*/
function renderEvent(ev) {
    document.getElementById("title").innerText = ev.title;
    document.getElementById("desc").innerText = ev.description;
    document.getElementById("loc").innerText = ev.location;
    document.getElementById("time").innerText =
        `${format(ev.startDate)} — ${format(ev.endDate)}`;
}

function format(date) {
    return new Date(date).toLocaleString();
}

/*----------------------------------------------------
    COUNTDOWN TIMER
----------------------------------------------------*/
function startCountdown(startDate) {
    const el = document.getElementById("countdown");

    function update() {
        const now = new Date();
        const start = new Date(startDate);
        const diff = start - now;

        if (diff <= 0) {
            el.innerText = "Event started";
            return;
        }

        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        el.innerText = `Starts in ${h}h ${m}m ${s}s`;
    }

    update();
    setInterval(update, 1000);
}

/*----------------------------------------------------
    REGISTER / UNREGISTER BUTTON
----------------------------------------------------*/
async function setupRegisterButton(ev, user) {
    const btn = document.getElementById("reg-btn");

    if (!user || user.role === "organizer") {
        btn.style.display = "none";
        return;
    }

    const eventStarted = new Date() >= new Date(ev.startDate);
    if (eventStarted) {
        btn.style.display = "none";
        return;
    }

    const res = await fetch(`${API}/events/${ev._id}/is-registered`, {
        headers: getAuthHeaders()
    });
    const data = await res.json();

    if (data.registered) {
        btn.innerText = "Unregister";
        btn.onclick = () => unregister(ev._id);
    } else {
        btn.innerText = "Register";
        btn.onclick = () => register(ev._id);
    }
}

/******** REGISTER ********/
async function register(eventId) {
    const res = await fetch(`${API}/events/${eventId}/register`, {
        method: "POST",
        headers: getAuthHeaders()
    });

    const data = await res.json();
    if (!res.ok) return alert(data.message);

    location.reload();
}

/******** UNREGISTER ********/
async function unregister(eventId) {
    if (!confirm("Cancel registration?")) return;

    const res = await fetch(`${API}/events/${eventId}/unregister`, {
        method: "DELETE",
        headers: getAuthHeaders()
    });

    const data = await res.json();
    if (!res.ok) return alert(data.message);

    location.reload();
}

/*----------------------------------------------------
    LOAD ATTENDEES
----------------------------------------------------*/
async function loadAttendees(id) {
    const res = await fetch(`${API}/events/${id}/attendees`, {
        headers: getAuthHeaders()
    });

    const data = await res.json();
    const attendees = data.attendees || [];

    const box = document.getElementById("attendees");
    box.innerHTML = "";

    if (attendees.length === 0) {
        box.innerHTML = "<p>No attendees yet.</p>";
        return;
    }

    attendees.forEach(a => {
        const p = document.createElement("p");
        p.innerText = `${a.name} (${a.email})`;
        box.appendChild(p);
    });
}

/*----------------------------------------------------
    RENDER REVIEWS
----------------------------------------------------*/
function renderReviews(reviews) {
    const box = document.getElementById("reviews");
    box.innerHTML = "";

    if (!reviews.length) {
        box.innerHTML = "<p>No reviews yet</p>";
        return;
    }

    reviews.forEach(r => {
        const div = document.createElement("div");
        div.className = "review-card";
        div.innerHTML = `
            <strong>${r.user?.name}</strong> — ⭐ ${r.rating}
            <p>${r.comment}</p>
        `;
        box.appendChild(div);
    });
}
