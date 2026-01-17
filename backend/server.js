require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes (mount early; they will error if DB isn't ready, but server won't start until DB connects)
app.use("/api/auth", require("./routes/auth"));
app.use("/api/events", require("./routes/events"));
app.use("/api/users", require("./routes/users"));
app.use("/api/admin", require("./routes/admin"));


const PORT = process.env.PORT || 5000;

async function start() {
  try {
    // Provide both SRV and optional legacy URIs
    const uriSRV = process.env.MONGO_URI; // e.g. mongodb+srv://...
    const uriLegacy = process.env.MONGO_URI_LEGACY; // optional fallback: mongodb://host1:27017,host2:27017/...
    await connectDB(uriSRV, uriLegacy);
    // Start reminder cron (only if mail config present)
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const reminder = require("./cron/reminder");
        reminder.scheduleReminders();
        console.log("Reminder cron scheduled");
      } catch (err) {
        console.warn("Could not start reminder cron:", err.message || err);
      }
    }

    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error("Failed to start server due to DB connection error:");
    console.error(err && err.message ? err.message : err);
    if (err.original) console.error("Original error:", err.original);
    // Exit so nodemon shows the crash. If you'd rather keep server running without DB, remove this.
    process.exit(1);
  }
}

start();