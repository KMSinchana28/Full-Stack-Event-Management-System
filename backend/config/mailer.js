// backend/config/mailer.js
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === "true" || false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/* =====================
   CORE SEND FUNCTION
===================== */
async function sendMail(opts) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  const mail = {
    from,
    ...opts,
  };

  return transporter.sendMail(mail);
}

/* =====================
   TEMPLATE HELPERS
===================== */

// User approved
async function sendUserApprovedMail(user) {
  return sendMail({
    to: user.email,
    subject: "Evently Account Approved",
    text: `Hello ${user.name},

Your Evently account has been approved by the admin.
You can now log in and start using the platform.

Regards,
Evently Team`,
  });
}

// User rejected
async function sendUserRejectedMail(user) {
  return sendMail({
    to: user.email,
    subject: "Evently Account Rejected",
    text: `Hello ${user.name},

Your Evently account request was rejected by the admin.
If you believe this is a mistake, please contact support.

Regards,
Evently Team`,
  });
}

// Event approved
async function sendEventApprovedMail(event) {
  return sendMail({
    to: event.organizer.email,
    subject: "Your Event Has Been Approved",
    text: `Hello ${event.organizer.name},

Your event "${event.title}" has been approved and is now live on Evently.

Event Date: ${new Date(event.date).toDateString()}

Regards,
Evently Team`,
  });
}

// Event rejected
async function sendEventRejectedMail(event) {
  return sendMail({
    to: event.organizer.email,
    subject: "Your Event Has Been Rejected",
    text: `Hello ${event.organizer.name},

Your event "${event.title}" was rejected by the admin.
Please review the event details and submit again.

Regards,
Evently Team`,
  });
}

/* =====================
   EXPORTS
===================== */
module.exports = {
  sendMail,
  sendUserApprovedMail,
  sendUserRejectedMail,
  sendEventApprovedMail,
  sendEventRejectedMail,
};
