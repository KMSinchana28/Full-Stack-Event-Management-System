const mongoose = require("mongoose");

const EventSchema = new mongoose.Schema({
  title: String,
  description: String,
  location: String,
  startDate: Date,
  endDate: Date,
  capacity: Number,

  attendeesCount: { type: Number, default: 0 },

  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },

  // 🔹 NEW: admin approval fields
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "approved", // keeps existing events visible
  },

  rejectionReason: {
    type: String,
    default: "",
  },

  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Event", EventSchema);
