const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },

  role: {
    type: String,
    enum: ["attendee", "organizer"],
    default: "attendee",
  },

  // 🔹 NEW FIELDS (Admin approval system)
  status: {
    type: String,
    enum: ["pending", "approved", "rejected", "suspended"],
    default: "approved", // IMPORTANT: keeps existing users working
  },

  rejectionReason: {
    type: String,
    default: "",
  },

  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", UserSchema);
