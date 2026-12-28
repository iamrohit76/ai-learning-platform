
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

  const resetLink = `${frontendUrl.replace(/\/$/, "")}/reset-password#token=${encodeURIComponent(resetToken)}`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "Reset Your Password - LearnSphere",

    text: `Hello ${name},

We received a request to reset your password.

Click the link below to reset your password:
${resetLink}

This link will expire in 15 minutes.

If you did not request this, please ignore this email.

LearnSphere`,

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

        <p>Regards,<br />LearnSphere Team</p>
      </div>
    `,
  });
};

export const isEmailConfigured = () =>
  ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "EMAIL_FROM"].every(
    (variable) => Boolean(process.env[variable])
  );

export const sendAnnouncementEmail = async ({
  recipients,
  title,
  message,
  senderName = "LearnSphere Administration",
}) => {
  if (!isEmailConfigured() || !Array.isArray(recipients) || recipients.length === 0) {
    return { sent: 0, skipped: true };
  }

  const transporter = createTransporter();
  const safeTitle = String(title).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
  const safeMessage = String(message)
    .replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char])
    .replace(/\n/g, "<br />");

  let sent = 0;
  const uniqueEmails = [...new Set(recipients.map((email) => String(email || "").trim()).filter(Boolean))];
  const batchSize = 50;

  for (let index = 0; index < uniqueEmails.length; index += batchSize) {
    const batch = uniqueEmails.slice(index, index + batchSize);
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      bcc: batch,
      subject: `${title} - LearnSphere Announcement`,
      text: `${title}\n\n${message}\n\nSent by ${senderName} on LearnSphere`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #4f46e5; margin: 0 0 8px;">LearnSphere Announcement</p>
          <h2 style="margin: 0 0 16px; color: #0f172a;">${safeTitle}</h2>
          <div style="color: #334155; line-height: 1.6; font-size: 15px;">${safeMessage}</div>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="font-size: 12px; color: #64748b; margin: 0;">Sent by ${String(senderName).replace(/[&<>"']/g, "")} · LearnSphere Platform</p>
        </div>
      `,
    });
    sent += batch.length;
  }

  return { sent, skipped: false };
};

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

export const sendVerificationEmail = async ({ email, name, verificationToken }) => {
  if (!isEmailConfigured() || !process.env.CLIENT_URL) {
    return { sent: false, skipped: true };
  }

  const transporter = createTransporter();
  const verifyLink = `${process.env.CLIENT_URL.replace(/\/$/, "")}/verify-email#token=${encodeURIComponent(verificationToken)}`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "Verify Your Email - LearnSphere",
    text: `Hello ${name},\n\nWelcome to LearnSphere! Verify your email using this link:\n${verifyLink}\n\nThis link expires in 24 hours.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px;">
        <h2>Verify Your Email</h2>
        <p>Hello ${escapeHtml(name)},</p>
        <p>Welcome to LearnSphere! Click the button below to verify your email address:</p>
        <a href="${verifyLink}" style="display: inline-block; padding: 12px 20px; background: #4f46e5; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">
          Verify Email
        </a>
        <p style="margin-top: 16px; color: #64748b; font-size: 13px;">This link expires in 24 hours.</p>
      </div>
    `,
  });

  return { sent: true, skipped: false };
};

export const sendEnrollmentEmail = async ({ email, name, courseTitle }) => {
  if (!isEmailConfigured()) {
    return { sent: false, skipped: true };
  }

  const transporter = createTransporter();
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `Enrolled in ${courseTitle} - LearnSphere`,
    text: `Hello ${name},\n\nYou have successfully enrolled in "${courseTitle}". You can start learning right away on LearnSphere.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px;">
        <h2>Enrollment Confirmed</h2>
        <p>Hello ${escapeHtml(name)},</p>
        <p>You are now enrolled in <strong>${escapeHtml(courseTitle)}</strong>. Jump into your lessons anytime from your LearnSphere dashboard.</p>
      </div>
    `,
  });

  return { sent: true, skipped: false };
};

export const sendQuizResultEmail = async ({
  email,
  name,
  quizTitle,
  obtainedMarks,
  totalMarks,
  percentage,
  isPassed,
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, skipped: true };
  }

  const transporter = createTransporter();
  const outcome = isPassed ? "Passed" : "Needs Review";
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `Quiz Result: ${quizTitle} (${outcome}) - LearnSphere`,
    text: `Hello ${name},\n\nYour quiz "${quizTitle}" has been evaluated.\nScore: ${obtainedMarks}/${totalMarks} (${percentage}%)\nStatus: ${outcome}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px;">
        <h2>Quiz Result Summary</h2>
        <p>Hello ${escapeHtml(name)},</p>
        <p>Your assessment <strong>${escapeHtml(quizTitle)}</strong> has been evaluated:</p>
        <ul>
          <li><strong>Score:</strong> ${obtainedMarks} / ${totalMarks} (${percentage}%)</li>
          <li><strong>Outcome:</strong> ${outcome}</li>
        </ul>
      </div>
    `,
  });

  return { sent: true, skipped: false };
};
