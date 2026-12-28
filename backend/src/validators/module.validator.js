
import { z } from "zod";

export const createModuleSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Module title must be at least 3 characters")
      .max(150, "Module title cannot exceed 150 characters"),

    description: z
      .string()
      .trim()
      .max(1000, "Description cannot exceed 1000 characters")
      .default(""),

    order: z
      .number()
      .int("Module order must be an integer")
      .min(1, "Module order must be at least 1")
      .max(1000, "Module order cannot exceed 1000"),

    isPublished: z.boolean().optional().default(false),
  })
  .strict();

export const updateModuleSchema = createModuleSchema
  .partial()
  .strict();
