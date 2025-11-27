const express = require("express");
const auth = require("../middleware/authMiddleware");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const Review = require("../models/Review");

const router = express.Router();

/**
 * NOTE: route order matters.
 * - routes like "/:id/is-registered" and "/:id/attendees" must be BEFORE "/:id"
 */

// CHECK IF USER REGISTERED (attendee)
router.get("/:id/is-registered", auth, async (req, res) => {
  const reg = await Registration.findOne({
    event: req.params.id,
    user: req.user._id
  });
  res.json({ registered: !!reg });
});

// GET ATTENDEES (returns registrations populated with user)
router.get("/:id/attendees", async (req, res) => {
  const attendees = await Registration.find({ event: req.params.id })
    .populate("user", "name email");
  res.json(attendees);
});

// GET ALL EVENTS (home)
router.get("/", async (req, res) => {
  const events = await Event.find().populate("organizer", "name");
  res.json(events);
});

// GET ONE EVENT + REVIEWS (auth required so we can detect alreadyReviewed)
router.get("/:id", auth, async (req, res) => {
  const event = await Event.findById(req.params.id).populate("organizer", "name");
  if (!event) return res.status(404).json({ message: "Event not found" });

  const reviews = await Review.find({ event: req.params.id }).populate("user", "name");

  const existing = await Review.findOne({
    event: req.params.id,
    user: req.user._id
  });
  const alreadyReviewed = !!existing;

  res.json({ event, reviews, alreadyReviewed });
});

// CREATE EVENT (organizer only)
router.post("/", auth, async (req, res) => {
  if (req.user.role !== "organizer") return res.status(403).json({ message: "Not allowed" });

  const event = await Event.create({
    ...req.body,
    organizer: req.user._id,
  });

  res.json(event);
});

// REGISTER TO EVENT (attendee only)
router.post("/:id/register", auth, async (req, res) => {
  try {
    await Registration.create({
      event: req.params.id,
      user: req.user._id,
    });
    res.json({ message: "Registered" });
  } catch (err) {
    res.status(400).json({ message: "Already registered" });
  }
});

// UPDATE EVENT (organizer only)
router.put("/:id", auth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: "Event not found" });
  if (String(event.organizer) !== String(req.user._id)) return res.status(403).json({ message: "Not allowed" });

  const updated = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(updated);
});

// DELETE EVENT (organizer only) — cascade deletes registrations & reviews
router.delete("/:id", auth, async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: "Event not found" });
  if (String(event.organizer) !== String(req.user._id)) return res.status(403).json({ message: "Not allowed" });

  await Registration.deleteMany({ event: req.params.id });
  await Review.deleteMany({ event: req.params.id });
  await Event.findByIdAndDelete(req.params.id);

  res.json({ message: "Event deleted" });
});

// POST REVIEW (attendee only) — prevents duplicate reviews server-side
router.post("/:id/review", auth, async (req, res) => {
  const existing = await Review.findOne({
    event: req.params.id,
    user: req.user._id
  });

  if (existing) return res.status(400).json({ message: "You already reviewed this event" });

  const review = await Review.create({
    event: req.params.id,
    user: req.user._id,
    rating: req.body.rating,
    comment: req.body.comment,
  });

  res.json(review);
});

module.exports = router;
