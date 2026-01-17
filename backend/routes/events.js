// backend/routes/events.js
const express = require("express");
const auth = require("../middleware/authMiddleware");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const Review = require("../models/Review");
const User = require("../models/User");
const mailer = require("../config/mailer");

const router = express.Router();

/* ===========================
   ORGANIZER: MY APPROVED EVENTS
   (MUST COME FIRST)
   =========================== */
router.get("/my/approved", auth, async (req, res) => {
  try {
    if (req.user.role !== "organizer") {
      return res.status(403).json({ message: "Not allowed" });
    }

    const events = await Event.find({
      organizer: req.user._id,
      status: "approved",
    }).populate("organizer", "name");

    return res.json(events);
  } catch (err) {
    console.error("MY APPROVED EVENTS ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/* ===========================
   GET ALL EVENTS (HOME)
   =========================== */
router.get("/", async (req, res) => {
  try {
    const events = await Event.find({ status: "approved" })
      .populate("organizer", "name");
    return res.json(events);
  } catch (err) {
    console.error("GET EVENTS ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/* ===========================
   CHECK IF USER IS REGISTERED
   =========================== */
router.get("/:id/is-registered", auth, async (req, res) => {
  try {
    const reg = await Registration.findOne({
      event: req.params.id,
      user: req.user._id,
    });
    return res.json({ registered: !!reg });
  } catch (err) {
    console.error("IS-REGISTERED ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/* ===========================
   GET ATTENDEES
   =========================== */
router.get("/:id/attendees", auth, async (req, res) => {
  try {
    const regs = await Registration.find({ event: req.params.id })
      .populate("user", "name email");

    const attendees = regs.map(r => ({
      id: r.user._id,
      name: r.user.name,
      email: r.user.email,
    }));

    return res.json({ attendees });
  } catch (err) {
    console.error("ATTENDEE ERROR:", err);
    return res.status(500).json({ message: "Could not load attendees" });
  }
});

/* ===========================
   GET EVENT + REVIEWS
   =========================== */
router.get("/:id", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizer", "name");

    if (!event || event.status !== "approved") {
      return res.status(404).json({ message: "Event not found" });
    }

    const reviews = await Review.find({ event: req.params.id })
      .populate("user", "name");

    const existing = await Review.findOne({
      event: req.params.id,
      user: req.user._id,
    });

    return res.json({
      event,
      reviews,
      alreadyReviewed: !!existing,
    });
  } catch (err) {
    console.error("GET EVENT ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/* ===========================
   CREATE EVENT (ORGANIZER)
   =========================== */
router.post("/", auth, async (req, res) => {
  if (req.user.role !== "organizer") {
    return res.status(403).json({ message: "Not allowed" });
  }

  try {
    const event = await Event.create({
      ...req.body,
      organizer: req.user._id,
      status: "pending", // admin approval required
    });

    return res.json(event);
  } catch (err) {
    console.error("CREATE EVENT ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/* ===========================
   REGISTER TO EVENT
   =========================== */
router.post("/:id/register", auth, async (req, res) => {
  try {
    await Registration.create({
      event: req.params.id,
      user: req.user._id,
    });

    const user = await User.findById(req.user._id);
    const event = await Event.findById(req.params.id)
      .populate("organizer", "name email");

    if (user && event) {
      mailer.sendMail({
        to: user.email,
        subject: `Registered: ${event.title}`,
        text: `Hi ${user.name}, You are registered for "${event.title}".`,
      }).catch(console.error);
    }

    return res.json({ message: "Registered" });
  } catch (err) {
    return res.status(400).json({ message: "Already registered" });
  }
});

/* ===========================
   UNREGISTER FROM EVENT
   =========================== */
router.delete("/:id/unregister", auth, async (req, res) => {
  try {
    const reg = await Registration.findOneAndDelete({
      event: req.params.id,
      user: req.user._id,
    });

    if (!reg) {
      return res.status(404).json({ message: "Not registered" });
    }

    return res.json({ message: "Unregistered" });
  } catch (err) {
    console.error("UNREGISTER ERROR:", err);
    return res.status(500).json({ message: "Could not unregister" });
  }
});

/* ===========================
   UPDATE EVENT
   =========================== */
router.put("/:id", auth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: "Event not found" });

  if (String(event.organizer) !== String(req.user._id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  const updated = await Event.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
  });

  return res.json(updated);
});

/* ===========================
   DELETE EVENT
   =========================== */
router.delete("/:id", auth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: "Event not found" });

  if (String(event.organizer) !== String(req.user._id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  await Registration.deleteMany({ event: req.params.id });
  await Review.deleteMany({ event: req.params.id });
  await Event.findByIdAndDelete(req.params.id);

  return res.json({ message: "Event deleted" });
});

/* ===========================
   ADD REVIEW
   =========================== */
router.post("/:id/review", auth, async (req, res) => {
  const existing = await Review.findOne({
    event: req.params.id,
    user: req.user._id,
  });

  if (existing) {
    return res.status(400).json({ message: "You already reviewed this event" });
  }

  const review = await Review.create({
    event: req.params.id,
    user: req.user._id,
    rating: req.body.rating,
    comment: req.body.comment,
  });

  return res.json(review);
});

module.exports = router;
