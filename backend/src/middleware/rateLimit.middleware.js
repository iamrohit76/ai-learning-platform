
import rateLimit from "express-rate-limit";

// Common rate-limit response
const rateLimitHandler = (message) => (req, res) => {
  return res.status(429).json({
    success: false,
    message,
  });
};

// General API rate limiter
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  skipSuccessfulRequests: false,

  handler: rateLimitHandler(
    "Too many requests. Please try again later."
  ),
});

// Authentication rate limiter
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  skipSuccessfulRequests: false,

  handler: rateLimitHandler(
    "Too many authentication attempts. Please try again after 15 minutes."
  ),
});
