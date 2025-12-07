// backend/cron/reminder.js
const cron = require("node-cron");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const User = require("../models/User");
const mailer = require("../config/mailer");

function scheduleReminders() {
  // run every hour
  cron.schedule("0 * * * *", async () => {
    try {
      const now = new Date();
      const in24hFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      // Find events starting within the next 24-25 hours (avoid duplicates)
      const startWindowBegin = new Date(in24hFromNow.getTime() - (60 * 60 * 1000)); // 23-24h
      const startWindowEnd = new Date(in24hFromNow.getTime() + (60 * 60 * 1000));   // 24-25h

      const events = await Event.find({
        startDate: { $gte: startWindowBegin, $lte: startWindowEnd }
      }).populate("organizer", "name email");

      for (const ev of events) {
        const regs = await Registration.find({ event: ev._id }).populate("user", "name email");
        for (const r of regs) {
          if (!r.user || !r.user.email) continue;
          // send reminder to attendee
          await mailer.sendMail({
            to: r.user.email,
            subject: `Reminder: ${ev.title} starts in about 24 hours`,
            text: `Hi ${r.user.name || "there"},\n\nThis is a reminder that "${ev.title}" will start on ${new Date(ev.startDate).toLocaleString()}.\n\nSee you there!\nEvently`
          }).catch(console.error);
        }
      }
    } catch (err) {
      console.error("Reminder cron error:", err);
    }
  }, {
    scheduled: true,
    timezone: "UTC"
  });
}

module.exports = { scheduleReminders };
