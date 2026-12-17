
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

    category: z
      .string()
      .trim()
      .min(2, "Category is required")
      .max(100),

    difficulty: z
      .enum(["beginner", "intermediate", "advanced"])
      .default("beginner"),

    duration: z
      .number()
      .min(0, "Duration cannot be negative")
      .default(0),

    thumbnail: z.string().trim().default(""),
  })
  .strict();

export const updateCourseSchema = createCourseSchema
  .partial()
  .strict();
