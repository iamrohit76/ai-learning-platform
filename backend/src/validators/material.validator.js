
import { z } from "zod";

const publishedFlag = z.preprocess(
  (value) => {
    if (value === "true") return true;
    if (value === "false") return false;
    return value;
  },
  z.boolean()
);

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

    isPublished: publishedFlag.default(false),
  })
  .strict();

export const updateMaterialSchema = z
  .object({
    title: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().max(1000).optional(),
    isPublished: publishedFlag.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one material field to update.",
  });
