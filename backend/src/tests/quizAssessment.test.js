import { afterEach, describe, expect, jest, test } from "@jest/globals";
import Enrollment from "../models/Enrollment.js";
import Question from "../models/Question.js";
import Quiz from "../models/Quiz.js";
import QuizAttempt from "../models/QuizAttempt.js";
import {
  evaluateAnswers,
  getPublishedQuizzes,
  resumeQuizAttempt,
  startQuizAttempt,
} from "../services/studentQuiz.service.js";
import { createQuizSchema } from "../validators/quiz.validator.js";
import { saveQuizAnswerSchema } from "../validators/studentQuiz.validator.js";

const studentId = "507f1f77bcf86cd799439011";
const courseId = "507f1f77bcf86cd799439012";
const quizId = "507f1f77bcf86cd799439013";
const attemptId = "507f1f77bcf86cd799439014";
const questionId = "507f1f77bcf86cd799439015";

const makeQuery = (value) => ({
  select: jest.fn().mockReturnThis(),
  populate: jest.fn().mockReturnThis(),
  sort: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  lean: jest.fn().mockResolvedValue(value),
});

afterEach(() => jest.restoreAllMocks());

describe("quiz assessment flow", () => {
  test("quiz settings validate attempt limits, instructions, and reward configuration", () => {
    const quiz = {
      title: "Quiz",
      duration: 10,
      passingMarks: 1,
      instructions: "Read every question.",
      maxAttempts: 2,
      rewardXP: 10,
      rewardPoints: 5,
      highScoreThreshold: 90,
      questions: [{
        questionText: "Question?",
        topic: "Basics",
        questionType: "mcq",
        options: [
          { text: "A" },
          { text: "B" },
          { text: "C" },
          { text: "D" },
        ],
        correctOptionIndex: 0,
        marks: 1,
        order: 1,
      }],
    };

    expect(createQuizSchema.safeParse(quiz).success).toBe(true);
    expect(createQuizSchema.safeParse({ ...quiz, maxAttempts: 0 }).success).toBe(false);
    expect(createQuizSchema.safeParse({ ...quiz, rewardXP: 1.5 }).success).toBe(false);
  });

  test("multiple-select answer can be cleared and is counted as unanswered", () => {
    expect(saveQuizAnswerSchema.safeParse({
      questionId,
      selectedOptionIndices: [],
    }).success).toBe(true);

    const result = evaluateAnswers({
      questions: [{
        _id: questionId,
        questionText: "Choose every correct answer.",
        questionType: "multiple_select",
        options: [{ text: "A" }, { text: "B" }, { text: "C" }, { text: "D" }],
        correctOptionIndices: [0, 2],
        marks: 2,
        explanation: "A and C are correct.",
      }],
      answers: [{ questionId, selectedOptionIndices: [] }],
      quiz: { passingMarks: 1, negativeMarking: false, negativeMarksPerWrongAnswer: 0 },
      totalMarks: 2,
    });

    expect(result).toMatchObject({
      obtainedMarks: 0,
      correctAnswers: 0,
      wrongAnswers: 0,
      unanswered: 1,
      resultDetails: [{
        isAnswered: false,
        correctOptionIndices: [0, 2],
        explanation: "A and C are correct.",
      }],
    });
  });

  test("available quizzes are limited to enrolled courses and report real attempt counts", async () => {
    jest.spyOn(Enrollment, "find").mockReturnValue(
      makeQuery([{ course: courseId }])
    );
    jest.spyOn(QuizAttempt, "find").mockReturnValue(makeQuery([]));
    jest.spyOn(Quiz, "find").mockReturnValue(makeQuery([{
      _id: quizId,
      course: { _id: courseId, title: "Course" },
      maxAttempts: 2,
    }]));
    jest.spyOn(Quiz, "countDocuments").mockResolvedValue(1);
    jest.spyOn(Question, "aggregate").mockResolvedValue([{ _id: quizId, total: 3 }]);
    jest.spyOn(QuizAttempt, "aggregate").mockResolvedValue([{ _id: quizId, total: 1 }]);

    const result = await getPublishedQuizzes({ studentId, page: 1, limit: 10 });

    const queryFilter = Quiz.find.mock.calls[0][0];
    expect(queryFilter.$and[1].$or[0].course.$in.map((id) => id.toString())).toContain(courseId);
    expect(result.quizzes[0]).toMatchObject({
      totalQuestions: 3,
      attemptsUsed: 1,
      remainingAttempts: 1,
    });
  });

  test("attempt resume is owner-scoped and never returns the answer key", async () => {
    const attempt = {
      _id: attemptId,
      student: studentId,
      quiz: quizId,
      status: "in_progress",
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      quizSnapshot: { title: "Quiz", duration: 10, totalMarks: 1 },
      questionSnapshot: [{
        question: questionId,
        questionText: "Question?",
        questionType: "mcq",
        options: [{ text: "A" }, { text: "B" }],
        correctOptionIndex: 1,
        marks: 1,
        order: 1,
      }],
      questionOrder: [questionId],
      answers: [],
      isModified: () => false,
    };
    jest.spyOn(QuizAttempt, "findOne").mockResolvedValue(attempt);
    jest.spyOn(Quiz, "findById").mockReturnValue(makeQuery({
      _id: quizId,
      duration: 10,
      course: null,
    }));

    const result = await resumeQuizAttempt({ attemptId, studentId });

    expect(QuizAttempt.findOne).toHaveBeenCalledWith({ _id: attemptId, student: studentId });
    expect(result.questions[0]).not.toHaveProperty("correctOptionIndex");
    expect(result.questions[0]).not.toHaveProperty("explanation");
  });

  test("starting a quiz is blocked after the configured number of attempts", async () => {
    jest.spyOn(QuizAttempt, "findOne").mockResolvedValue(null);
    jest.spyOn(Quiz, "findOne").mockReturnValue(makeQuery({
      _id: quizId,
      course: null,
      duration: 10,
      maxAttempts: 1,
    }));
    jest.spyOn(QuizAttempt, "countDocuments").mockResolvedValue(1);
    const createAttempt = jest.spyOn(QuizAttempt, "create");

    await expect(startQuizAttempt({ quizId, studentId })).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(createAttempt).not.toHaveBeenCalled();
  });
});
