import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

export const sendMail = async ({ to, subject, text }) => {
  await transporter.sendMail({
    from: `"FlashDrop" <${process.env.GMAIL_USER}>`,
    to,
    subject,
    text,
  });
};