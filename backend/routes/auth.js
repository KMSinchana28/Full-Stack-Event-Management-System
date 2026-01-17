const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

// SIGNUP
router.post("/signup", async (req, res) => {
  const { name, email, password, role } = req.body;

  let user = await User.findOne({ email });
  if (user) return res.status(400).json({ message: "Email already exists" });

  const hashed = await bcrypt.hash(password, 10);

  // 🔹 Admin approval logic
  let status = "approved"; // attendees
  if (role === "organizer") {
    status = "pending";
  }

  user = await User.create({
    name,
    email,
    password: hashed,
    role,
    status,
  });

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

  res.json({ token, user });
});

// LOGIN
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ message: "Invalid email" });
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    return res.status(400).json({ message: "Wrong password" });
  }

  // 🔹 NEW: approval check (CORE ADMIN LOGIC)
  if (user.status !== "approved") {
    return res.status(403).json({
      message: "Account not approved",
      reason: user.rejectionReason || "Waiting for admin approval",
      status: user.status,
    });
  }

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

  res.json({ token, user });
});

module.exports = router;
