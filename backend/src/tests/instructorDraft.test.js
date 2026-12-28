import { expect, jest, test } from "@jest/globals";
import mongoose from "mongoose";
import Draft from "../models/AIQuestionDraft.js";
import Course from "../models/Course.js";
import Material from "../models/LearningMaterial.js";
import { generateAIDraftSchema } from "../validators/ai.validator.js";

const generateQuizQuestions = jest.fn();
jest.unstable_mockModule("../services/ai.service.js", () => ({ generateQuizQuestions }));
const { generateAndSaveAIDraft } = await import("../services/aiDraft.service.js");
const id = () => new mongoose.Types.ObjectId().toString();
const courseId = id();
const instructorId = id();
const input = { courseId, topic: "binary tree", difficulty: "easy", numberOfQuestions: 10 };
const actor = { instructorId, role: "instructor" };

test("topic alone needs a course and only the course owner can generate", async () => {
  expect(generateAIDraftSchema.safeParse({ ...input, courseId: undefined }).success).toBe(false);
  jest.spyOn(Course, "findById").mockReturnValue({ lean: async () => ({ instructor: id() }) });
  await expect(generateAndSaveAIDraft({ ...input, ...actor })).rejects.toMatchObject({ statusCode: 403 });
  expect(generateQuizQuestions).not.toHaveBeenCalled();
});

test("rejects mismatched reference files before generation", async () => {
  jest.spyOn(Material, "findById").mockReturnValue({ lean: async () => ({ course: id() }) });
  await expect(generateAndSaveAIDraft({ ...actor, ...input, materialId: id() })).rejects.toMatchObject({ statusCode: 400 });
});

test.each([false, true])("validates and stores ten questions with file=%s", async withFile => {
  const materialId = withFile ? id() : undefined;
  const body = generateAIDraftSchema.parse({ ...input, materialId });
  jest.spyOn(Course, "findById").mockReturnValue({ lean: async () => ({ _id: courseId, instructor: instructorId }) });
  jest.spyOn(Material, "findById").mockReturnValue({ lean: async () => ({
    _id: materialId, course: courseId, extractedText: "Tree notes",
  }) });
  generateQuizQuestions.mockResolvedValue(Array.from({ length: 10 }, (_, i) => ({
    questionText: "Question " + i, correctOptionIndex: 1,
    options: ["A", "B", "C", "D"].map(text => ({ text })),
  })));
  let saved;
  jest.spyOn(Draft, "create").mockImplementation(async data => {
    saved = new Draft(data);
    await saved.validate();
    return saved;
  });
  jest.spyOn(Draft, "findById").mockReturnValue({ populate() { return this; }, lean: () => saved });
  const draft = await generateAndSaveAIDraft({ ...body, ...actor });
  expect(generateQuizQuestions).toHaveBeenLastCalledWith(expect.objectContaining({ content: withFile ? "Tree notes" : "" }));
  expect(draft.questions).toHaveLength(10);
  expect(draft.material?.toString()).toBe(materialId);
});
