import { describe, expect, test } from "@jest/globals";
import Question from "../models/Question.js";
import { evaluateAnswers } from "../services/studentQuiz.service.js";
import { createQuizSchema } from "../validators/quiz.validator.js";
import {
  saveQuizAnswerSchema,
  submitQuizAttemptSchema,
} from "../validators/studentQuiz.validator.js";

const questionId = "507f1f77bcf86cd799439011";
const quizId = "507f1f77bcf86cd799439012";
const options = [
  { text: "Option A" },
  { text: "Option B" },
  { text: "Option C" },
  { text: "Option D" },
];

describe("multiple-select quiz questions", () => {
  test("quiz creation accepts multiple correct options and rejects invalid answer keys", () => {
    const question = {
      questionText: "Select the valid choices",
      topic: "Basics",
      questionType: "multiple_select",
      options,
      correctOptionIndices: [0, 2],
      marks: 2,
      order: 1,
    };
    const quiz = {
      title: "Quiz",
      duration: 10,
      passingMarks: 2,
      questions: [question],
    };

    expect(createQuizSchema.safeParse(quiz).success).toBe(true);
    expect(
      createQuizSchema.safeParse({
        ...quiz,
        questions: [{ ...question, correctOptionIndices: [0] }],
      }).success
    ).toBe(false);
    expect(
      createQuizSchema.safeParse({
        ...quiz,
        questions: [{ ...question, correctOptionIndices: [0, 0] }],
      }).success
    ).toBe(false);
    expect(
      createQuizSchema.safeParse({
        ...quiz,
        questions: [{ ...question, correctOptionIndex: 0 }],
      }).success
    ).toBe(false);
  });

  test("question model validates multiple-select answer keys", () => {
    const question = new Question({
      quiz: quizId,
      questionText: "Select the valid choices",
      topic: "Basics",
      questionType: "multiple_select",
      options,
      correctOptionIndices: [0, 2],
      marks: 2,
      order: 1,
    });
    expect(question.validateSync()).toBeUndefined();

    question.correctOptionIndices = [0, 4];
    expect(question.validateSync()).toBeDefined();
  });

  test("answer validation accepts unique multiple selections and rejects mixed formats", () => {
    expect(
      saveQuizAnswerSchema.safeParse({
        questionId,
        selectedOptionIndices: [0, 2],
      }).success
    ).toBe(true);
    expect(
      saveQuizAnswerSchema.safeParse({
        questionId,
        selectedOptionIndex: 0,
        selectedOptionIndices: [0, 2],
      }).success
    ).toBe(false);
    expect(
      submitQuizAttemptSchema.safeParse({
        answers: [{ questionId, selectedOptionIndices: [1, 1] }],
      }).success
    ).toBe(false);
  });

  test("server awards marks only for an exact set of correct selections", () => {
    const question = {
      _id: questionId,
      questionType: "multiple_select",
      options,
      correctOptionIndices: [0, 2],
      marks: 2,
    };
    const quiz = {
      passingMarks: 2,
      negativeMarking: true,
      negativeMarksPerWrongAnswer: 1,
    };

    const result = evaluateAnswers({
      questions: [question],
      answers: [
        { questionId, selectedOptionIndices: [2, 0] },
      ],
      quiz,
      totalMarks: 2,
    });
    expect(result).toMatchObject({
      obtainedMarks: 2,
      correctAnswers: 1,
      wrongAnswers: 0,
      isPassed: true,
    });

    const incorrect = evaluateAnswers({
      questions: [question],
      answers: [{ questionId, selectedOptionIndices: [0] }],
      quiz,
      totalMarks: 2,
    });
    expect(incorrect).toMatchObject({
      obtainedMarks: 0,
      correctAnswers: 0,
      wrongAnswers: 1,
      isPassed: false,
    });
  });
});
