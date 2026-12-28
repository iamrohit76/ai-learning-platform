import { expect, jest, test } from "@jest/globals";

const records = [
  { _id: "hidden", quiz: { showResultImmediately: true }, quizSnapshot: { showResultImmediately: false },
    percentage: 100, answers: [{ question: "hidden-question" }] },
  { _id: "legacy", quiz: { showResultImmediately: true }, percentage: 40 },
  { _id: "deleted", quiz: null, percentage: 90 },
];
jest.unstable_mockModule("../models/QuizAttempt.js", () => ({
  default: { find: () => ({
    select() { return this; }, populate() { return this; }, sort() { return this; },
    lean: async () => records,
  }) },
}));
const { getStudentQuizAnalytics, getStudentTopicAnalytics } = await import("../services/aiAnalytics.service.js");

test("only released attempts contribute to student scores and topic recommendations", async () => {
  const analytics = await getStudentQuizAnalytics("student");
  expect(analytics.totalAttempts).toBe(1);
  expect(analytics.averagePercentage).toBe(40);
  expect(analytics.recentPerformance[0].attemptId).toBe("legacy");
  expect((await getStudentTopicAnalytics("student")).topicPerformance).toEqual([]);
});
