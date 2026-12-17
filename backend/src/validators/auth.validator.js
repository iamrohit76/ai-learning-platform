
import { z } from "zod";

// ==========================================
// REGISTER VALIDATOR
// ==========================================

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),

  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(254)
    .transform((value) => value.toLowerCase()),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .max(72, "Password is too long")
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

// ==========================================
// EMAIL VERIFICATION VALIDATOR
// ==========================================

export const verifyEmailSchema = z.object({
  token: z
    .string()
    .length(64, "Invalid verification token")
    .regex(/^[a-f0-9]{64}$/i, "Invalid verification token"),
});

// ==========================================
// LOGIN VALIDATOR
// ==========================================

export const loginSchema = z.object({
  email: z
    .string()
    .email("Please enter a valid email")
    .transform((value) => value.toLowerCase().trim()),

  password: z
    .string()
    .min(1, "Password is required"),
});

// ==========================================
// REFRESH TOKEN VALIDATOR
// ==========================================

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

// ==========================================
// FORGOT PASSWORD VALIDATOR
// ==========================================

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(254)
    .transform((value) => value.toLowerCase()),
});

// ==========================================
// RESET PASSWORD VALIDATOR
// ==========================================

export const resetPasswordSchema = z.object({
  token: z
    .string()
    .length(64, "Invalid or expired reset token")
    .regex(/^[a-f0-9]{64}$/i, "Invalid reset token"),

  newPassword: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .max(72, "Password cannot exceed 72 characters")
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
});
