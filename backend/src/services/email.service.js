
import nodemailer from "nodemailer";

const createTransporter = () => {
  const requiredVariables = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASS",
    "EMAIL_FROM",
  ];

  for (const variable of requiredVariables) {
    if (!process.env[variable]) {
      throw new Error(`${variable} is missing from environment variables`);
    }
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

export const sendPasswordResetEmail = async ({
  email,
  name,
  resetToken,
}) => {
  const transporter = createTransporter();

  const frontendUrl = process.env.CLIENT_URL;

  if (!frontendUrl) {
    throw new Error("CLIENT_URL is missing from environment variables");
  }

  const resetLink = `${frontendUrl.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(resetToken)}`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "Reset Your Password - AI Learning Platform",

    text: `Hello ${name},

We received a request to reset your password.

Click the link below to reset your password:
${resetLink}

This link will expire in 15 minutes.

If you did not request this, please ignore this email.

AI Learning Platform`,

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px;">
        <h2>Password Reset Request</h2>

        <p>Hello ${String(name).replace(/[&<>"']/g, (char) => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char])},</p>

        <p>We received a request to reset your password.</p>

        <p>Click the button below to create a new password:</p>

        <a href="${resetLink}"
          style="display: inline-block; padding: 12px 20px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;">
          Reset Password
        </a>

        <p>This link will expire in <strong>15 minutes</strong>.</p>

        <p>If you did not request this, please ignore this email.</p>

        <p>Regards,<br />AI Learning Platform Team</p>
      </div>
    `,
  });
};
