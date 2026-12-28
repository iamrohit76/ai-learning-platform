import { z } from "zod";

export const reviewCourseSchema = z
  .object({
    action: z.enum(["approve", "reject", "archive", "restore"]),
    reason: z
      .string()
      .trim()
      .max(1000, "Reason cannot exceed 1000 characters")
      .default(""),
  })
  .strict()
  .refine(
    (data) => data.action !== "reject" || data.reason.trim().length >= 3,
    {
      message: "A rejection reason (at least 3 characters) is required.",
      path: ["reason"],
    }
  );

export const adminQuizListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(100).default(""),
  status: z.enum(["draft", "published", "archived"]).optional(),
  courseId: z.string().trim().optional(),
  instructorId: z.string().trim().optional(),
});

export const adminAIContentListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(100).default(""),
  status: z
    .enum(["pending_instructor", "pending_admin", "approved", "rejected"])
    .optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  courseId: z.string().trim().optional(),
  instructorId: z.string().trim().optional(),
});

export const reviewAIContentSchema = z
  .object({
    action: z.enum(["approve", "reject"]),
    note: z
      .string()
      .trim()
      .max(1000, "Review note cannot exceed 1000 characters")
      .default(""),
  })
  .strict()
  .refine(
    (data) => data.action !== "reject" || data.note.trim().length >= 3,
    {
      message: "A rejection reason (at least 3 characters) is required.",
      path: ["note"],
    }
  );
