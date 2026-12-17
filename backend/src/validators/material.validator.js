
import { z } from "zod";

export const createMaterialSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Material title must be at least 2 characters")
      .max(150, "Material title cannot exceed 150 characters"),

    description: z
      .string()
      .trim()
      .max(1000, "Description cannot exceed 1000 characters")
      .default(""),

    courseId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid course ID"),

    moduleId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid module ID")
      .optional(),

    lessonId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid lesson ID")
      .optional(),

    isPublished: z.boolean().default(false),
  })
  .strict();
