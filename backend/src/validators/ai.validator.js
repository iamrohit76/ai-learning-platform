
import { z } from "zod";

export const summarizeSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(50, "Text must contain at least 50 characters")
      .max(50000, "Text cannot exceed 50000 characters"),
  })
  .strict();

export const explainTopicSchema = z
  .object({
    topic: z
      .string()
      .trim()
      .min(2, "Topic must contain at least 2 characters")
      .max(200, "Topic cannot exceed 200 characters"),

    content: z
      .string()
      .trim()
      .min(10, "Content must contain at least 10 characters")
      .max(30000, "Content cannot exceed 30000 characters"),
  })
  .strict();

// Generate quiz questions validation
export const generateQuestionsSchema = z
  .object({
    topic: z
      .string()
      .trim()
      .min(2, "Topic must contain at least 2 characters")
      .max(200, "Topic cannot exceed 200 characters"),

    difficulty: z.enum(["easy", "medium", "hard"], {
      message: "Difficulty must be easy, medium, or hard",
    }),

    numberOfQuestions: z
      .number()
      .int("Number of questions must be an integer")
      .min(1, "At least 1 question is required")
      .max(20, "Maximum 20 questions are allowed"),

    content: z
      .string()
      .trim()
      .max(30000, "Reference content cannot exceed 30000 characters")
      .optional()
      .default(""),
  })
  .strict();

// Answer student question using course material
export const answerCourseQuestionSchema = z
  .object({
    question: z
      .string()
      .trim()
      .min(2, "Question must contain at least 2 characters")
      .max(2000, "Question cannot exceed 2000 characters"),

    materialId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid learning material ID"),
  })
  .strict();

// Send message in an AI conversation
export const sendConversationMessageSchema = z
  .object({
    question: z
      .string()
      .trim()
      .min(2, "Question must contain at least 2 characters")
      .max(2000, "Question cannot exceed 2000 characters"),

    materialId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid learning material ID")
      .optional(),
  })
  .strict();
