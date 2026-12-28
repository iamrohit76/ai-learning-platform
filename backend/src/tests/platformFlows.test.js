import { afterEach, describe, expect, jest, test } from "@jest/globals";
import {
  generateAIDraftSchema,
  updateAIDraftSchema,
} from "../validators/ai.validator.js";
import {
  sendVerificationEmail,
  sendEnrollmentEmail,
  sendQuizResultEmail,
} from "../services/email.service.js";
import QuizAttempt from "../models/QuizAttempt.js";
import { getStudentQuizHistory } from "../services/studentQuiz.service.js";

describe("Platform Flows (AI Drafts, Emails, Student History)", () => {
  afterEach(() => jest.restoreAllMocks());

  test("AI draft generation and update schemas enforce valid structures", () => {
    expect(
      generateAIDraftSchema.safeParse({
        materialId: "507f1f77bcf86cd799439011",
        topic: "Binary Trees",
        difficulty: "medium",
        numberOfQuestions: 5,
      }).success
    ).toBe(true);

    expect(
      generateAIDraftSchema.safeParse({
        materialId: "invalid-id",
        topic: "Binary Trees",
        difficulty: "medium",
        numberOfQuestions: 5,
      }).success
    ).toBe(false);

    expect(
      updateAIDraftSchema.safeParse({
        questions: [
          {
            questionText: "What is the time complexity of binary search?",
            questionType: "mcq",
            options: [
              { text: "O(log n)" },
              { text: "O(n)" },
              { text: "O(n^2)" },
              { text: "O(1)" },
            ],
            correctOptionIndex: 0,
            marks: 1,
            explanation: "Halves search space each step.",
            status: "approved",
          },
        ],
      }).success
    ).toBe(true);
  });

  test("Email helpers degrade gracefully when SMTP env vars are not configured", async () => {
    const prevHost = process.env.SMTP_HOST;
    delete process.env.SMTP_HOST;

    await expect(
      sendVerificationEmail({
        email: "test@example.com",
        name: "Test",
        verificationToken: "a".repeat(64),
      })
    ).resolves.toMatchObject({ skipped: true });

    await expect(
      sendEnrollmentEmail({
        email: "test@example.com",
        name: "Test",
        courseTitle: "React",
      })
    ).resolves.toMatchObject({ skipped: true });

    await expect(
      sendQuizResultEmail({
        email: "test@example.com",
        name: "Test",
        quizTitle: "Quiz 1",
        obtainedMarks: 8,
        totalMarks: 10,
        percentage: 80,
        isPassed: true,
      })
    ).resolves.toMatchObject({ skipped: true });

    if (prevHost !== undefined) process.env.SMTP_HOST = prevHost;
  });

  test("getStudentQuizHistory scopes query to authenticated student and evaluated statuses", async () => {
    const chain = {
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([]),
    };
    const findSpy = jest.spyOn(QuizAttempt, "find").mockReturnValue(chain);
    const countSpy = jest.spyOn(QuizAttempt, "countDocuments").mockResolvedValue(0);

    const result = await getStudentQuizHistory({
      studentId: "507f1f77bcf86cd799439011",
      page: 1,
      limit: 10,
    });

    expect(findSpy).toHaveBeenCalledWith({
      student: "507f1f77bcf86cd799439011",
      status: { $in: ["submitted", "evaluated", "expired"] },
    });
    expect(countSpy).toHaveBeenCalled();
    expect(result.attempts).toEqual([]);
    expect(result.pagination.totalPages).toBe(1);
  });
});
