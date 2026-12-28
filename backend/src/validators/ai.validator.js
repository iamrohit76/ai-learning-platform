
import { z } from "zod";

export const summarizeSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, "Enter lesson notes or a topic to summarize.")
      .max(50000, "Text cannot exceed 50000 characters"),
    courseTitle: z.string().trim().max(300).optional(),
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

export const generateAIDraftSchema = z
  .object({
    courseId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid course ID").optional(),
    materialId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid learning material ID").optional(),
    topic: z
      .string()
      .trim()
      .min(2, "Topic must contain at least 2 characters")
      .max(100, "Topic cannot exceed 100 characters"),
    difficulty: z.enum(["easy", "medium", "hard"]),
    numberOfQuestions: z.coerce
      .number()
      .int("Number of questions must be an integer")
      .min(1, "At least 1 question is required")
      .max(20, "Maximum 20 questions are allowed"),
  })
  .strict()
  .refine(data => data.courseId || data.materialId, "Select a course or learning material.");

export const updateAIDraftSchema = z
  .object({
    questions: z
      .array(
        z
          .object({
            _id: z.string().optional(),
            questionText: z.string().trim().min(3).max(2000),
            questionType: z.literal("mcq").default("mcq"),
            options: z
              .array(z.object({ text: z.string().trim().min(1) }).strict())
              .length(4, "Each MCQ question must have 4 options"),
            correctOptionIndex: z.number().int().min(0).max(3),
            marks: z.number().int().min(1).default(1),
            explanation: z.string().trim().max(1000).optional().default(""),
            status: z.enum(["draft", "approved", "discarded"]),
          })
          .strict()
      )
      .min(1, "At least one question is required"),
  })
  .strict();
