
import { z } from "zod";

// ==========================================
// UPDATE PROFILE VALIDATOR
// ==========================================

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(100, "Name cannot exceed 100 characters")
      .optional(),

    bio: z
      .string()
      .trim()
      .max(500, "Bio cannot exceed 500 characters")
      .optional(),

    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{7,15}$/, "Invalid phone number")
      .optional(),

    avatar: z
      .string()
      .trim()
      .url("Please provide a valid avatar URL")
      .max(2048, "Avatar URL is too long")
      .optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "Please provide at least one field to update",
    }
  );

// ==========================================
// CHANGE PASSWORD VALIDATOR
// ==========================================

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required")
      .max(72, "Password cannot exceed 72 characters"),

    newPassword: z
      .string()
      .min(8, "New password must contain at least 8 characters")
      .max(72, "Password cannot exceed 72 characters")
      .regex(/[A-Z]/, "Password must contain an uppercase letter")
      .regex(/[a-z]/, "Password must contain a lowercase letter")
      .regex(/[0-9]/, "Password must contain a number"),
  })
  .strict()
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "New password must be different from current password",
      path: ["newPassword"],
    }
  );
