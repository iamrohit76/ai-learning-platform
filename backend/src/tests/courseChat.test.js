import { afterEach, expect, jest, test } from "@jest/globals";
import Conversation from "../models/AIConversation.js";
import Course from "../models/Course.js";
import Module from "../models/Module.js";
import Lesson from "../models/Lesson.js";
import Enrollment from "../models/Enrollment.js";
import Material from "../models/LearningMaterial.js";
const generateContent = jest.fn();
jest.unstable_mockModule("@google/genai", () => ({
  GoogleGenAI: jest.fn(() => ({ models: { generateContent } })),
}));
const { sendConversationMessageController } = await import("../controllers/ai.controller.js");

afterEach(() => jest.restoreAllMocks());

const id = "123456789012345678901234";
function query(value) {
  return {
    populate() { return this; },
    select() { return this; },
    sort() { return this; },
    limit() { return this; },
    lean: async () => value,
  };
}

async function send(body, enrolled = true) {
  jest.spyOn(Conversation, "findOne").mockReturnValue(query({ course: { _id: id } }));
  jest.spyOn(Conversation, "findOneAndUpdate").mockResolvedValue({ _id: id });
  jest.spyOn(Material, "findOne").mockReturnValue(query(null));
  jest.spyOn(Enrollment, "findOne").mockReturnValue(query(enrolled ? {} : null));
  jest.spyOn(Course, "findOne").mockReturnValue(query({ title: "Programming in C" }));
  jest.spyOn(Module, "distinct").mockResolvedValue([id]);
  jest.spyOn(Lesson, "find").mockReturnValue(query([{ title: "Pointers" }]));
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  await sendConversationMessageController({ params: { id }, user: { id }, body }, res, error => { throw error; });
  return res;
}

test("saves a greeting for a course without uploads", async () => {
  const res = await send({ question: "HII" });
  expect(res.status).toHaveBeenCalledWith(200);
  expect(Conversation.findOneAndUpdate).toHaveBeenCalled();
  expect(res.json.mock.calls[0][0].data.answer).toMatch(/^Hi!/);
});

test("uses published lessons for questions without uploads", async () => {
  jest.replaceProperty(process, "env", { ...process.env, GEMINI_API_KEY: "test" });
  generateContent.mockResolvedValueOnce({ text: "A pointer stores an address." });
  const res = await send({ question: "Explain the first lesson" });
  expect(res.status).toHaveBeenCalledWith(200);
  expect(Module.distinct).toHaveBeenCalledWith("_id", { course: id, isPublished: true });
  expect(Lesson.find).toHaveBeenCalledWith({ module: { $in: [id] }, isPublished: true });
  expect(generateContent.mock.calls[0][0].contents).toContain("Pointers");
  const instructions = generateContent.mock.calls[0][0].config.systemInstruction;
  expect(instructions).toContain("one worked example");
  expect(instructions).toContain("under 120 words");
  expect(instructions).toContain("expected output");
});

test("missing explicit material still returns 404", async () => {
  const res = await send({ question: "Explain pointers", materialId: id });
  expect(res.status).toHaveBeenCalledWith(404);
  expect(Course.findOne).not.toHaveBeenCalled();
});

test("checks enrollment before loading course content", async () => {
  const res = await send({ question: "Explain pointers" }, false);
  expect(res.status).toHaveBeenCalledWith(403);
  expect(Course.findOne).not.toHaveBeenCalled();
});
