
import { z } from "zod";

const nullableDateSchema = z.preprocess(
  (value) => (value === null ? null : value),
  z.coerce.date().nullable()
);

const questionSchema = z
  .object({
    questionText: z
      .string()
      .trim()
      .min(3, "Question must contain at least 3 characters")
      .max(2000, "Question cannot exceed 2000 characters"),

    questionType: z.enum(["mcq", "true_false"]),

    options: z
      .array(
        z
          .object({
            text: z.string().trim().min(1, "Option cannot be empty"),
          })
          .strict()
      )
      .min(2, "At least 2 options are required")
      .max(6, "Maximum 6 options are allowed"),

    correctOptionIndex: z
      .number()
      .int()
      .min(0, "Invalid correct option"),

    marks: z.number().positive("Marks must be greater than 0"),

    explanation: z.string().trim().max(1000).optional().default(""),

    order: z
      .number()
      .int()
      .positive("Question order must be positive"),
  })
  .strict()
  .superRefine((question, ctx) => {
    if (question.correctOptionIndex >= question.options.length) {
      ctx.addIssue({
        code: "custom",
        path: ["correctOptionIndex"],
        message: "Correct option index is outside the options list",
      });
    }

    if (
      question.questionType === "true_false" &&
      question.options.length !== 2
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "True/False questions must have exactly 2 options",
      });
    }
  });

export const createQuizSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Quiz title must contain at least 3 characters")
      .max(150),

    description: z.string().trim().max(1000).optional().default(""),

    course: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid course ID")
      .optional()
      .nullable(),

    duration: z.number().int().positive("Duration must be greater than 0"),

    passingMarks: z.number().min(0, "Passing marks cannot be negative"),

    startDate: nullableDateSchema.optional(),

    endDate: nullableDateSchema.optional(),

    shuffleQuestions: z.boolean().optional().default(false),

    showResultImmediately: z.boolean().optional().default(true),

    negativeMarking: z.boolean().optional().default(false),

    negativeMarksPerWrongAnswer: z.number().min(0).optional().default(0),

    questions: z
      .array(questionSchema)
      .min(1, "At least one question is required"),
  })
  .strict()
  .superRefine((quiz, ctx) => {
    const totalMarks = quiz.questions.reduce(
      (total, question) => total + question.marks,
      0
    );

    if (quiz.passingMarks > totalMarks) {
      ctx.addIssue({
        code: "custom",
        path: ["passingMarks"],
        message: "Passing marks cannot exceed total marks",
      });
    }

    if (quiz.negativeMarking && quiz.negativeMarksPerWrongAnswer <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["negativeMarksPerWrongAnswer"],
        message: "Negative marks must be greater than 0 when enabled",
      });
    }

    if (quiz.startDate && quiz.endDate && quiz.endDate <= quiz.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be after start date",
      });
    }

    const orders = quiz.questions.map((question) => question.order);

    if (new Set(orders).size !== orders.length) {
      ctx.addIssue({
        code: "custom",
        path: ["questions"],
        message: "Question order values must be unique",
      });
    }
  });

// UPDATE QUIZ

export const updateQuizSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Quiz title must contain at least 3 characters")
      .max(150)
      .optional(),

    description: z.string().trim().max(1000).optional(),

    course: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid course ID")
      .nullable()
      .optional(),

    duration: z
      .number()
      .int()
      .positive("Duration must be greater than 0")
      .optional(),

    passingMarks: z
      .number()
      .min(0, "Passing marks cannot be negative")
      .optional(),

    startDate: nullableDateSchema.optional(),

    endDate: nullableDateSchema.optional(),

    shuffleQuestions: z.boolean().optional(),

    showResultImmediately: z.boolean().optional(),

    negativeMarking: z.boolean().optional(),

    negativeMarksPerWrongAnswer: z.number().min(0).optional(),

    questions: z
      .array(questionSchema)
      .min(1, "At least one question is required")
      .optional(),
  })
  .strict()
  .superRefine((quiz, ctx) => {
    if (Object.keys(quiz).length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "At least one field is required to update the quiz",
      });
    }

    if (quiz.questions) {
      const totalMarks = quiz.questions.reduce(
        (total, question) => total + question.marks,
        0
      );

      if (
        quiz.passingMarks !== undefined &&
        quiz.passingMarks > totalMarks
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["passingMarks"],
          message: "Passing marks cannot exceed total marks",
        });
      }

      const orders = quiz.questions.map((question) => question.order);

      if (new Set(orders).size !== orders.length) {
        ctx.addIssue({
          code: "custom",
          path: ["questions"],
          message: "Question order values must be unique",
        });
      }
    }

    if (
      quiz.negativeMarking === true &&
      quiz.negativeMarksPerWrongAnswer !== undefined &&
      quiz.negativeMarksPerWrongAnswer <= 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["negativeMarksPerWrongAnswer"],
        message: "Negative marks must be greater than 0 when enabled",
      });
    }

    if (
      quiz.startDate instanceof Date &&
      quiz.endDate instanceof Date &&
      quiz.endDate <= quiz.startDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be after start date",
      });
    }
  });

// UPDATE QUIZ STATUS

export const updateQuizStatusSchema = z
  .object({
    status: z.enum(["draft", "published", "archived"], {
      message: "Status must be draft, published, or archived",
    }),
  })
  .strict();

// APPROVED AI QUESTIONS

const approvedAIQuestionSchema = z
  .object({
    questionText: z
      .string()
      .trim()
      .min(3, "Question must contain at least 3 characters")
      .max(2000),

    questionType: z.literal("mcq"),

    options: z
      .array(
        z
          .object({
            text: z.string().trim().min(1, "Option cannot be empty"),
          })
          .strict()
      )
      .length(4, "AI questions must contain exactly 4 options"),

    correctOptionIndex: z.number().int().min(0).max(3),

    marks: z.number().int().positive(),

    explanation: z.string().trim().max(1000).optional().default(""),
  })
  .strict();

export const addApprovedAIQuestionsSchema = z
  .object({
    questions: z
      .array(approvedAIQuestionSchema)
      .min(1, "At least one approved question is required")
      .max(20, "Maximum 20 questions can be added at once"),
  })
  .strict();
