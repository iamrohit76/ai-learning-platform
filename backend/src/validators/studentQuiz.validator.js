
import { z } from "zod";

const answerSchema = z
  .object({
    questionId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid question ID"),
    selectedOptionIndex: z.number().int().min(0).optional(),
    selectedOptionIndices: z.array(z.number().int().min(0)).max(4).optional(),
  })
  .strict()
  .superRefine((answer, ctx) => {
    const hasSingle = answer.selectedOptionIndex !== undefined;
    const hasMultiple = answer.selectedOptionIndices !== undefined;
    if (hasSingle === hasMultiple) {
      ctx.addIssue({
        code: "custom",
        path: ["selectedOptionIndex"],
        message: "Provide either a single selected option or multiple selected options.",
      });
    }
    if (
      hasMultiple &&
      new Set(answer.selectedOptionIndices).size !== answer.selectedOptionIndices?.length
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["selectedOptionIndices"],
        message: "Selected options must be unique.",
      });
    }
  });

export const saveQuizAnswerSchema = answerSchema;

export const submitQuizAttemptSchema = z
  .object({
    answers: z
      .array(answerSchema)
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
