const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const sendEmail = async ({ to, subject, text, html }) => {
  try {
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is missing from environment variables.");
    }

    if (!process.env.EMAIL_FROM) {
      throw new Error("EMAIL_FROM is missing from environment variables.");
    }

    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    });

    if (error) {
      throw new Error(error.message);
    }

    console.log("Email sent successfully:", data.id);

    return data;
  } catch (error) {
    console.error("EMAIL SENDING ERROR:", error.message);
    throw error;
  }
};

module.exports = sendEmail;