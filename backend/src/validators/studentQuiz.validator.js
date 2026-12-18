
import { z } from "zod";

export const submitQuizAttemptSchema = z
  .object({
    answers: z
      .array(
        z
          .object({
            questionId: z
              .string()
              .regex(/^[0-9a-fA-F]{24}$/, "Invalid question ID"),

            selectedOptionIndex: z
              .number()
              .int()
              .min(0, "Selected option cannot be negative")
              .max(5, "Selected option index cannot exceed 5"),
          })
          .strict()
      )
      .min(1, "At least one answer is required")
      .max(200, "Maximum 200 answers are allowed"),
  })
  .strict()
  .superRefine((data, ctx) => {
    const questionIds = data.answers.map((answer) =>
      answer.questionId.toLowerCase()
    );

    if (new Set(questionIds).size !== questionIds.length) {
      ctx.addIssue({
        code: "custom",
        path: ["answers"],
        message: "Duplicate question answers are not allowed",
      });
    }
  });
