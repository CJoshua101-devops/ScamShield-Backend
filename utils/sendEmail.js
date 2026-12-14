const nodemailer = require("nodemailer");

const sendEmail = async ({ to, subject, text, html }) => {
  try {
    if (!process.env.SMTP_USER) {
      throw new Error("SMTP_USER is missing from environment variables.");
    }

    if (!process.env.SMTP_PASS) {
      throw new Error("SMTP_PASS is missing from environment variables.");
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const result = await transporter.sendMail({
      from: {
        name: "ScamShield",
        address: process.env.SMTP_USER,
      },
      to,
      subject,
      text,
      html,
    });

    console.log("Email sent successfully:", result.messageId);

    return result;
  } catch (error) {
    console.error("EMAIL SENDING ERROR:", error.message);
    throw error;
  }
};

module.exports = sendEmail;