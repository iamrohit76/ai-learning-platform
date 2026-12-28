
import { z } from "zod";

export const createCourseSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Course title must be at least 3 characters")
      .max(150, "Course title cannot exceed 150 characters"),

    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters")
      .max(3000, "Description cannot exceed 3000 characters"),

    shortDescription: z
      .string()
      .trim()
      .max(300, "Short description cannot exceed 300 characters")
      .default(""),

    learningObjectives: z
      .array(z.string().trim().min(3).max(300))
      .max(20)
      .default([]),

    prerequisites: z
      .array(z.string().trim().min(3).max(300))
      .max(20)
      .default([]),

    category: z
      .string()
      .trim()
      .min(2, "Category is required")
      .max(100, "Category cannot exceed 100 characters"),

    difficulty: z
      .enum(["beginner", "intermediate", "advanced"])
      .default("beginner"),

    duration: z
      .number()
      .int("Duration must be a whole number")
      .min(0, "Duration cannot be negative")
      .max(100000, "Duration is too large")
      .default(0),

    thumbnail: z
      .string()
      .trim()
      .max(2048, "Thumbnail URL is too long")
      .default(""),
  })
  .strict();

export const updateCourseSchema = createCourseSchema
  .extend({
    status: z.enum(["draft", "pending", "published", "rejected", "archived"]).optional(),
    rejectionReason: z.string().trim().max(1000).optional(),
  })
  .partial()
  .strict();
