import { afterEach, describe, expect, jest, test } from "@jest/globals";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import Quiz from "../models/Quiz.js";
import QuizAttempt from "../models/QuizAttempt.js";
import User from "../models/User.js";

const rewardedEvents = new Set();
const notifications = new Set();
const awardReward = jest.fn(async ({ eventKey }) => {
  const rewarded = !rewardedEvents.has(eventKey);
  rewardedEvents.add(eventKey);
  return { rewarded };
});
const updateLearningStreak = jest.fn(async () => ({}));
const checkAndUnlockAchievements = jest.fn(async () => ({}));
const sendQuizResultEmail = jest.fn(async () => ({}));
const createNotification = jest.fn(async (notification) => {
  notifications.add(notification.relatedId.toString());
  return notification;
});

jest.unstable_mockModule("../services/gamification.service.js", () => ({
  awardReward,
  updateLearningStreak,
}));
jest.unstable_mockModule("../services/achievement.service.js", () => ({
  checkAndUnlockAchievements,
}));
jest.unstable_mockModule("../services/email.service.js", () => ({
  sendQuizResultEmail,
}));
jest.unstable_mockModule("../services/notification.service.js", () => ({
  createNotification,
}));

const { submitQuizAttempt } = await import("../services/studentQuiz.service.js");

const studentId = new mongoose.Types.ObjectId();
const quizId = new mongoose.Types.ObjectId();
const attemptId = new mongoose.Types.ObjectId();
const questionId = new mongoose.Types.ObjectId();

const queryFor = (value) => ({
  session: jest.fn().mockResolvedValue(value),
  select: jest.fn().mockReturnThis(),
  lean: jest.fn().mockResolvedValue(value),
});

afterEach(() => {
  jest.restoreAllMocks();
  rewardedEvents.clear();
  notifications.clear();
  awardReward.mockClear();
  updateLearningStreak.mockClear();
  checkAndUnlockAchievements.mockClear();
  sendQuizResultEmail.mockClear();
  createNotification.mockClear();
});

describe("quiz rewards and evaluated result snapshots", () => {
  test("repeated submission reuses the saved result and reward event keys", async () => {
    const question = {
      question: questionId,
      questionText: "What is 2 + 2?",
      questionType: "mcq",
      options: [{ text: "3" }, { text: "4" }],
      correctOptionIndex: 1,
      marks: 2,
      explanation: "Adding two and two gives four.",
      order: 1,
    };
    const attempt = {
      _id: attemptId,
      student: studentId,
      quiz: quizId,
      startedAt: new Date(Date.now() - 5_000),
      expiresAt: new Date(Date.now() + 60_000),
      attemptNumber: 1,
      status: "in_progress",
      totalMarks: 2,
      quizSnapshot: {
        title: "Arithmetic",
        duration: 10,
        totalMarks: 2,
        passingMarks: 1,
        showResultImmediately: true,
        negativeMarking: false,
        negativeMarksPerWrongAnswer: 0,
        rewardXP: 2,
        rewardPoints: 1,
        passBonusXP: 3,
        passBonusPoints: 2,
        highScoreThreshold: 90,
        highScoreBonusXP: 4,
        highScoreBonusPoints: 3,
      },
      questionSnapshot: [question],
      questionOrder: [questionId],
      answers: [],
      save: jest.fn(async () => {}),
    };
    const quiz = {
      _id: quizId,
      title: "Arithmetic",
      course: null,
      duration: 10,
      totalMarks: 2,
      passingMarks: 1,
      showResultImmediately: true,
    };
    const session = {
      withTransaction: async (callback) => callback(),
      endSession: jest.fn(async () => {}),
    };

    jest.spyOn(mongoose, "startSession").mockResolvedValue(session);
    jest.spyOn(QuizAttempt, "findOne").mockReturnValue(queryFor(attempt));
    jest.spyOn(Quiz, "findById").mockReturnValue(queryFor(quiz));
    jest.spyOn(Notification, "exists").mockImplementation(async (filter) =>
      notifications.has(filter.relatedId.toString()) ? { _id: attemptId } : null
    );
    jest.spyOn(User, "findById").mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({ name: "Student", email: "student@example.test" }),
      }),
    });

    const params = {
      attemptId,
      studentId,
      answers: [{ questionId: questionId.toString(), selectedOptionIndex: 1 }],
    };
    const firstResult = await submitQuizAttempt(params);
    const savedQuestionText = attempt.resultDetails[0].questionText;
    attempt.questionSnapshot[0].questionText = "Edited after submission";
    const secondResult = await submitQuizAttempt(params);

    expect(firstResult).toMatchObject({ obtainedMarks: 2, isPassed: true });
    expect(secondResult).toMatchObject({ obtainedMarks: 2, isPassed: true });
    expect(attempt.status).toBe("evaluated");
    expect(attempt.resultDetails[0]).toMatchObject({
      questionText: savedQuestionText,
      correctOptionIndex: 1,
      explanation: "Adding two and two gives four.",
      isCorrect: true,
    });
    expect(new Set(awardReward.mock.calls.map(([args]) => args.eventKey))).toEqual(new Set([
      `quiz:${attemptId}:completion`,
      `quiz:${attemptId}:pass`,
      `quiz:${attemptId}:high-score`,
    ]));
    expect(rewardedEvents.size).toBe(3);
    expect(createNotification).toHaveBeenCalledTimes(1);
    expect(sendQuizResultEmail).toHaveBeenCalledTimes(1);
  });
});
