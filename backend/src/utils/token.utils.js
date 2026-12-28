import jwt from "jsonwebtoken";
import crypto from "crypto";

export const generateAccessToken = (user) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    }
  );
};

export const generateRefreshToken = (user, rememberMe = false) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      rememberMe,
    },
    process.env.JWT_REFRESH_SECRET,
    {
      expiresIn: rememberMe
        ? "30d"
        : process.env.JWT_REFRESH_EXPIRES_IN || "7d",
      jwtid: crypto.randomUUID(),
    }
  );
};

export const hashToken = (token) => {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(
    token,
    process.env.JWT_REFRESH_SECRET
  );
};