const express = require("express");
const auth = require("../middleware/authMiddleware");
const Event = require("../models/Event");
const Registration = require("../models/Registration");

const router = express.Router();

// get logged-in user
router.get("/me", auth, (req, res) => {
  res.json(req.user);
});

// organizer events
router.get("/me/events", auth, async (req, res) => {
  const events = await Event.find({ organizer: req.user._id });
  res.json(events);
});

// user registered events
router.get("/me/registrations", auth, async (req, res) => {
  const regs = await Registration.find({ user: req.user._id }).populate("event");
  res.json(regs);
});

module.exports = router;
