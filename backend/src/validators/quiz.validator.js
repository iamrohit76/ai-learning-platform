
import { z } from "zod";

// COMMON VALIDATORS

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

const nullableDateSchema = z.preprocess(
  (value) => (value === null ? null : value),
  z.coerce.date().nullable()
);

// QUESTION VALIDATOR

const questionSchema = z
  .object({
    questionText: z
      .string()
      .trim()
      .min(3, "Question must contain at least 3 characters")
      .max(2000, "Question cannot exceed 2000 characters"),

    topic: z
      .string()
      .trim()
      .min(2, "Topic must contain at least 2 characters")
      .max(100, "Topic cannot exceed 100 characters"),

    questionType: z.enum(["mcq", "multiple_select", "true_false"]),

    options: z
      .array(
        z
          .object({
            text: z
              .string()
              .trim()
              .min(1, "Option cannot be empty"),
          })
          .strict()
      ),

    correctOptionIndex: z
      .number()
      .int()
      .min(0, "Invalid correct option")
      .optional(),

    correctOptionIndices: z
      .array(z.number().int().min(0, "Invalid correct option"))
      .optional(),

    marks: z
      .number()
      .int()
      .positive("Marks must be greater than 0"),

    explanation: z
      .string()
      .trim()
      .max(1000)
      .optional()
      .default(""),

    order: z
      .number()
      .int()
      .positive("Question order must be positive"),
  })
  .strict()
  .superRefine((question, ctx) => {
    const expectedOptions =
      question.questionType === "true_false" ? 2 : 4;

    if (question.options.length !== expectedOptions) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message:
          question.questionType === "true_false"
            ? "True/False questions must have exactly 2 options"
            : "MCQ and multiple-select questions must have exactly 4 options",
      });
    }

    if (question.questionType === "multiple_select") {
      const indices = question.correctOptionIndices || [];
      if (question.correctOptionIndex !== undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["correctOptionIndex"],
          message:
            "Multiple-select questions must use correctOptionIndices only",
        });
      }
      if (
        indices.length < 2 ||
        new Set(indices).size !== indices.length ||
        indices.some((index) => index >= question.options.length)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["correctOptionIndices"],
          message:
            "Multiple-select questions need at least two unique correct options within the options list",
        });
      }
    } else {
      if (question.correctOptionIndices?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["correctOptionIndices"],
          message:
            "Only multiple-select questions can have multiple correct options",
        });
      }
      if (
        question.correctOptionIndex === undefined ||
        question.correctOptionIndex >= question.options.length
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["correctOptionIndex"],
          message:
            "Correct option index is outside the options list",
        });
      }
    }
  });

// COMMON QUESTION ORDER VALIDATION

const validateUniqueQuestionOrders = (questions, ctx) => {
  const orders = questions.map(
    (question) => question.order
  );

  if (new Set(orders).size !== orders.length) {
    ctx.addIssue({
      code: "custom",
      path: ["questions"],
      message: "Question order values must be unique",
    });
  }
};

// CREATE QUIZ

export const createQuizSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Quiz title must contain at least 3 characters")
      .max(150),

    description: z
      .string()
      .trim()
      .max(1000)
      .optional()
      .default(""),

    instructions: z.string().trim().max(3000).optional().default(""),

    maxAttempts: z.number().int().positive().nullable().optional().default(null),

    course: objectIdSchema
      .optional()
      .nullable(),

    duration: z
      .number()
      .int()
      .positive("Duration must be greater than 0"),

    passingMarks: z
      .number()
      .min(0, "Passing marks cannot be negative"),

    startDate: nullableDateSchema.optional(),

    endDate: nullableDateSchema.optional(),

    shuffleQuestions: z
      .boolean()
      .optional()
      .default(false),

    showResultImmediately: z
      .boolean()
      .optional()
      .default(true),

    negativeMarking: z
      .boolean()
      .optional()
      .default(false),

    negativeMarksPerWrongAnswer: z
      .number()
      .min(0)
      .optional()
      .default(0),

    rewardXP: z.number().int().min(0).optional().default(0),

    rewardPoints: z.number().int().min(0).optional().default(0),

    passBonusXP: z.number().int().min(0).optional().default(0),

    passBonusPoints: z.number().int().min(0).optional().default(0),

    highScoreThreshold: z.number().min(0).max(100).optional().default(90),

    highScoreBonusXP: z.number().int().min(0).optional().default(0),

    highScoreBonusPoints: z.number().int().min(0).optional().default(0),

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
        message:
          "Passing marks cannot exceed total marks",
      });
    }

    if (
      quiz.negativeMarking &&
      quiz.negativeMarksPerWrongAnswer <= 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["negativeMarksPerWrongAnswer"],
        message:
          "Negative marks must be greater than 0 when enabled",
      });
    }

    if (
      !quiz.negativeMarking &&
      quiz.negativeMarksPerWrongAnswer !== 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["negativeMarksPerWrongAnswer"],
        message:
          "Negative marks must be zero when negative marking is disabled",
      });
    }

    if (
      quiz.startDate &&
      quiz.endDate &&
      quiz.endDate <= quiz.startDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be after start date",
      });
    }

    validateUniqueQuestionOrders(
      quiz.questions,
      ctx
    );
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

    description: z
      .string()
      .trim()
      .max(1000)
      .optional(),

    instructions: z.string().trim().max(3000).optional(),

    maxAttempts: z.number().int().positive().nullable().optional(),

    course: objectIdSchema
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

    shuffleQuestions: z
      .boolean()
      .optional(),

    showResultImmediately: z
      .boolean()
      .optional(),

    negativeMarking: z
      .boolean()
      .optional(),

    negativeMarksPerWrongAnswer: z
      .number()
      .min(0)
      .optional(),

    rewardXP: z.number().int().min(0).optional(),

    rewardPoints: z.number().int().min(0).optional(),

    passBonusXP: z.number().int().min(0).optional(),

    passBonusPoints: z.number().int().min(0).optional(),

    highScoreThreshold: z.number().min(0).max(100).optional(),

    highScoreBonusXP: z.number().int().min(0).optional(),

    highScoreBonusPoints: z.number().int().min(0).optional(),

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
        message:
          "At least one field is required to update the quiz",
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
          message:
            "Passing marks cannot exceed total marks",
        });
      }

      validateUniqueQuestionOrders(
        quiz.questions,
        ctx
      );
    }

    if (
      quiz.negativeMarking === true &&
      quiz.negativeMarksPerWrongAnswer !== undefined &&
      quiz.negativeMarksPerWrongAnswer <= 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["negativeMarksPerWrongAnswer"],
        message:
          "Negative marks must be greater than 0 when enabled",
      });
    }

    if (
      quiz.negativeMarking === false &&
      quiz.negativeMarksPerWrongAnswer !== undefined &&
      quiz.negativeMarksPerWrongAnswer !== 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["negativeMarksPerWrongAnswer"],
        message:
          "Negative marks must be zero when negative marking is disabled",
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
    status: z.enum(
      ["draft", "published", "archived"],
      {
        message:
          "Status must be draft, published, or archived",
      }
    ),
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

    topic: z
      .string()
      .trim()
      .min(2, "Topic must contain at least 2 characters")
      .max(100, "Topic cannot exceed 100 characters"),

    questionType: z.literal("mcq"),

    options: z
      .array(
        z
          .object({
            text: z
              .string()
              .trim()
              .min(1, "Option cannot be empty"),
          })
          .strict()
      )
      .length(
        4,
        "AI questions must contain exactly 4 options"
      ),

    correctOptionIndex: z
      .number()
      .int()
      .min(0)
      .max(3),

    marks: z
      .number()
      .int()
      .positive(),

    explanation: z
      .string()
      .trim()
      .max(1000)
      .optional()
      .default(""),
  })
  .strict()
  .superRefine((question, ctx) => {
    if (
      question.correctOptionIndex >= question.options.length
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["correctOptionIndex"],
        message:
          "Correct option index is outside the options list",
      });
    }
  });

export const addApprovedAIQuestionsSchema = z
  .object({
    questions: z
      .array(approvedAIQuestionSchema)
      .min(1, "At least one approved question is required")
      .max(20, "Maximum 20 questions can be added at once"),
  })
  .strict();
