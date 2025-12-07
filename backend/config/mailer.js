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

module.exports = {
  sendMail: async (opts) => {
    const from = process.env.SMTP_FROM || process.env.SMTP_USER;
    const mail = {
      from,
      ...opts
    };
    return transporter.sendMail(mail);
  }
};
