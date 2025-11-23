const express = require("express");
const auth = require("../middleware/authMiddleware");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const Review = require("../models/Review");

const router = express.Router();

// get all events
router.get("/", async (req, res) => {
  const events = await Event.find().populate("organizer", "name");
  res.json(events);
});

// get event details
router.get("/:id", async (req, res) => {
  const event = await Event.findById(req.params.id).populate("organizer", "name");
  const reviews = await Review.find({ event: req.params.id }).populate("user", "name");
  res.json({ event, reviews });
});

// create an event
router.post("/", auth, async (req, res) => {
  if (req.user.role !== "organizer")
    return res.status(403).json({ message: "Not allowed" });

  const event = await Event.create({
    ...req.body,
    organizer: req.user._id,
  });

  res.json(event);
});

// register to event
router.post("/:id/register", auth, async (req, res) => {
  try {
    await Registration.create({
      event: req.params.id,
      user: req.user._id,
    });

    res.json({ message: "Registered" });
  } catch {
    res.status(400).json({ message: "Already registered" });
  }
});

// post review
router.post("/:id/review", auth, async (req, res) => {
  const review = await Review.create({
    event: req.params.id,
    user: req.user._id,
    rating: req.body.rating,
    comment: req.body.comment,
  });

  res.json(review);
});

module.exports = router;
