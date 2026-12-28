
import bcrypt from "bcrypt";
import crypto from "node:crypto";
import User from "../models/User.js";

import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  verifyRefreshToken,
} from "../utils/token.utils.js";

import { sendPasswordResetEmail, sendVerificationEmail } from "./email.service.js";

// REGISTER USER

export const registerUser = async ({ name, email, password, role = "student" }) => {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    const error = new Error("Email is already registered");
    error.statusCode = 409;
    throw error;
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const verificationToken = crypto.randomBytes(32).toString("hex");
  const hashedVerificationToken = hashToken(verificationToken);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role,
    isEmailVerified: false,
    emailVerificationToken: hashedVerificationToken,
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verificationSent = await deliverVerification(user, verificationToken);
  return { user, verificationSent };
};

async function deliverVerification(user, verificationToken) {
  try {
    const delivery = await sendVerificationEmail({
      email: user.email,
      name: user.name,
      verificationToken,
    });
    if (delivery.sent) return true;
  } catch {
    console.error("Verification email delivery failed.");
  }
  // Permit a retry after the next password-authenticated sign-in.
  await User.updateOne(
    { _id: user._id, emailVerificationToken: hashToken(verificationToken) },
    { $unset: { emailVerificationToken: 1, emailVerificationExpires: 1 } }
  );
  return false;
}

// VERIFY USER EMAIL

export const verifyUserEmail = async (token) => {
  const hashedToken = hashToken(token);

  const user = await User.findOneAndUpdate({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: new Date() },
    isEmailVerified: false,
  }, {
    $set: { isEmailVerified: true, emailVerificationToken: null, emailVerificationExpires: null },
  }, { new: true });

  if (!user) {
    const error = new Error("Invalid or expired verification token");
    error.statusCode = 400;
    throw error;
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
  };
};

// LOGIN USER

export const loginUser = async ({ email, password, role, rememberMe = false }) => {
  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  if (role && user.role !== role) {
    const error = new Error(`This account is registered as ${user.role}. Select the matching role to sign in.`);
    error.statusCode = 403;
    throw error;
  }

  if (user.accountStatus !== "active") {
    const error = new Error("Your account is not active");
    error.statusCode = 403;
    throw error;
  }

  if (!user.isEmailVerified) {
    const token = crypto.randomBytes(32).toString("hex");
    const issued = await User.findOneAndUpdate({
      _id: user._id, isEmailVerified: false,
      $or: [{ emailVerificationExpires: null }, { emailVerificationExpires: { $lte: new Date() } }],
    }, {
      $set: { emailVerificationToken: hashToken(token), emailVerificationExpires: new Date(Date.now() + 86400000) },
    });
    const failed = issued && !(await deliverVerification(user, token));
    const error = new Error(failed
      ? "Verification email could not be sent. Try signing in again later."
      : "Please verify your email before login. Check your inbox and spam folder.");
    error.statusCode = 403;
    throw error;
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user, rememberMe);

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    },
    accessToken,
    refreshToken,
  };
};

// REFRESH USER TOKEN

export const refreshUserToken = async (refreshToken) => {
  let decoded;

  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    const error = new Error("Invalid or expired refresh token");
    error.statusCode = 401;
    throw error;
  }

  if (!decoded.sub) {
    const error = new Error("Invalid refresh token");
    error.statusCode = 401;
    throw error;
  }

  const oldTokenHash = hashToken(refreshToken);

  const user = await User.findById(decoded.sub).select("+refreshTokenHash");

  if (
    !user ||
    !user.refreshTokenHash ||
    user.refreshTokenHash !== oldTokenHash
  ) {
    const error = new Error("Refresh token is invalid or already used");
    error.statusCode = 401;
    throw error;
  }

  if (!user.isEmailVerified || user.accountStatus !== "active") {
    const error = new Error("Account is not eligible for token refresh");
    error.statusCode = 403;
    throw error;
  }

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user, decoded.rememberMe === true);
  const newTokenHash = hashToken(newRefreshToken);

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      refreshTokenHash: oldTokenHash,
    },
    {
      $set: { refreshTokenHash: newTokenHash },
    },
    { new: true }
  );

  if (!updatedUser) {
    const error = new Error("Refresh token is invalid or already used");
    error.statusCode = 401;
    throw error;
  }

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

// LOGOUT USER

export const logoutUser = async (refreshToken) => {
  if (!refreshToken) {
    const error = new Error("Refresh token is required");
    error.statusCode = 400;
    throw error;
  }

  const tokenHash = hashToken(refreshToken);

  const user = await User.findOneAndUpdate(
    { refreshTokenHash: tokenHash },
    { $set: { refreshTokenHash: null } },
    { new: true }
  );

  if (!user) {
    const error = new Error("Invalid or already logged out refresh token");
    error.statusCode = 401;
    throw error;
  }

  return { loggedOut: true };
};

// FORGOT PASSWORD - SEND RESET EMAIL

export const forgotPasswordUser = async (email) => {
  const user = await User.findOne({ email });

  // Do not reveal whether an account exists.
  if (!user) {
    return;
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  const resetTokenHash = hashToken(resetToken);

  user.passwordResetToken = resetTokenHash;
  user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);

  await user.save();

  try {
    await sendPasswordResetEmail({
      email: user.email,
      name: user.name,
      resetToken,
    });
  } catch {
    // Keep the response identical for registered and unknown addresses.
    await User.updateOne(
      { _id: user._id, passwordResetToken: resetTokenHash },
      { $unset: { passwordResetToken: 1, passwordResetExpires: 1 } }
    );
    console.error("Password reset email delivery failed.");
  }
};

// RESET PASSWORD

export const resetPasswordUser = async ({ token, newPassword }) => {
  const resetTokenHash = hashToken(token);
  const hashedPassword = await bcrypt.hash(newPassword, 12);

  const user = await User.findOneAndUpdate(
    {
      passwordResetToken: resetTokenHash,
      passwordResetExpires: { $gt: new Date() },
    },
    {
      $set: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null,
        refreshTokenHash: null,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!user) {
    const error = new Error("Invalid or expired password reset token");
    error.statusCode = 400;
    throw error;
  }

  return {
    id: user._id,
    email: user.email,
  };
};
