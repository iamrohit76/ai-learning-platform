import { z } from "zod";

export const createReportSchema = z
  .object({
    targetType: z.enum(["course", "lesson", "material", "quiz", "user"]),
    targetId: z.string().trim().min(1, "Target ID is required"),
    reason: z.enum([
      "inappropriate_content",
      "copyright",
      "inaccurate_info",
      "spam",
      "broken_content",
      "harassment",
      "other",
    ]),
    description: z
      .string()
      .trim()
      .max(2000, "Description cannot exceed 2000 characters")
      .default(""),
    priority: z.enum(["low", "medium", "high"]).default("medium"),
  })
  .strict();

export const reportListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(100).default(""),
  status: z.enum(["open", "under_review", "resolved", "dismissed"]).optional(),
  targetType: z
    .enum(["course", "lesson", "material", "quiz", "user"])
    .optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  reason: z
    .enum([
      "inappropriate_content",
      "copyright",
      "inaccurate_info",
      "spam",
      "broken_content",
      "harassment",
      "other",
    ])
    .optional(),
});

export const moderateReportSchema = z
  .object({
    status: z.enum(["under_review", "resolved", "dismissed"]),
    resolutionAction: z
      .enum([
        "none",
        "content_unpublished",
        "content_archived",
        "user_warned",
        "user_suspended",
        "dismissed",
      ])
      .default("none"),
    note: z
      .string()
      .trim()
      .max(1000, "Moderation note cannot exceed 1000 characters")
      .default(""),
  })
  .strict();
