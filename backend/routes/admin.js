// backend/routes/admin.js

const express = require("express");
const User = require("../models/User");
const Event = require("../models/Event");
const adminAuth = require("../middleware/adminMiddleware");

const {
  sendUserApprovedMail,
  sendUserRejectedMail,
  sendEventApprovedMail,
  sendEventRejectedMail,
} = require("../config/mailer");

const router = express.Router();

/* ===========================
   GET PENDING ORGANIZERS
=========================== */
router.get("/users/pending", adminAuth, async (req, res) => {
  const users = await User.find({
    role: "organizer",
    status: "pending",
  }).select("-password");

  res.json(users);
});

/* ===========================
   APPROVE USER
=========================== */
router.put("/users/:id/approve", adminAuth, async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { status: "approved", rejectionReason: "" },
    { new: true }
  );

  // Send approval email
  try {
    await sendUserApprovedMail(user);
  } catch (err) {
    console.error("User approval mail failed:", err.message);
  }

  res.json({ message: "User approved", user });
});

/* ===========================
   REJECT USER
=========================== */
router.put("/users/:id/reject", adminAuth, async (req, res) => {
  const { reason } = req.body;

  const user = await User.findByIdAndUpdate(
    req.params.id,
    {
      status: "rejected",
      rejectionReason: reason || "Rejected by admin",
    },
    { new: true }
  );

  // Send rejection email
  try {
    await sendUserRejectedMail(user);
  } catch (err) {
    console.error("User rejection mail failed:", err.message);
  }

  res.json({ message: "User rejected", user });
});

/* ===========================
   GET PENDING EVENTS
=========================== */
router.get("/events/pending", adminAuth, async (req, res) => {
  const events = await Event.find({ status: "pending" })
    .populate("organizer", "name email");

  res.json(events);
});

/* ===========================
   APPROVE EVENT
=========================== */
router.put("/events/:id/approve", adminAuth, async (req, res) => {
  const event = await Event.findByIdAndUpdate(
    req.params.id,
    { status: "approved", rejectionReason: "" },
    { new: true }
  ).populate("organizer", "name email");

  //  Send approval email
  try {
    await sendEventApprovedMail(event);
  } catch (err) {
    console.error("Event approval mail failed:", err.message);
  }

  res.json({ message: "Event approved", event });
});

/* ===========================
   REJECT EVENT
=========================== */
router.put("/events/:id/reject", adminAuth, async (req, res) => {
  const { reason } = req.body;

  const event = await Event.findByIdAndUpdate(
    req.params.id,
    {
      status: "rejected",
      rejectionReason: reason || "Rejected by admin",
    },
    { new: true }
  ).populate("organizer", "name email");

  // Send rejection email
  try {
    await sendEventRejectedMail(event);
  } catch (err) {
    console.error("Event rejection mail failed:", err.message);
  }

  res.json({ message: "Event rejected", event });
});

module.exports = router;
