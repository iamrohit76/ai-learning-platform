
import { z } from "zod";

const lessonFieldsSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Lesson title must be at least 3 characters")
      .max(150, "Lesson title cannot exceed 150 characters"),

    description: z
      .string()
      .trim()
      .max(2000, "Description cannot exceed 2000 characters")
      .default(""),

    content: z
      .string()
      .max(100000, "Lesson content cannot exceed 100000 characters")
      .default(""),

    videoUrl: z
      .string()
      .trim()
      .max(2048, "Video URL is too long")
      .refine(
        (value) => value === "" || z.url().safeParse(value).success,
        "Please enter a valid video URL"
      )
      .default(""),

    duration: z
      .number()
      .int("Duration must be a whole number")
      .min(0, "Duration cannot be negative")
      .max(10000, "Duration is too large")
      .default(0),

    order: z
      .number()
      .int("Lesson order must be an integer")
      .min(1, "Lesson order must be at least 1")
      .max(1000, "Lesson order cannot exceed 1000"),

    isPublished: z.boolean().optional().default(false),
  })
  .strict();

export const createLessonSchema = lessonFieldsSchema.superRefine(
  (lesson, context) => {
    if (!lesson.content.trim() && !lesson.videoUrl.trim()) {
      context.addIssue({
        code: "custom",
        path: ["content"],
        message: "A lesson must include written content or a video URL.",
      });
    }
  }
);

export const updateLessonSchema = lessonFieldsSchema
  .partial()
  .strict();
