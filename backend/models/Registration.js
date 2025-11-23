const mongoose = require("mongoose");

const RegistrationSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now },
});

RegistrationSchema.index({ event: 1, user: 1 }, { unique: true });

module.exports = mongoose.model("Registration", RegistrationSchema);
