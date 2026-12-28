import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";

const generateContent = jest.fn();
const countTokens = jest.fn();

jest.unstable_mockModule("@google/genai", () => ({
  GoogleGenAI: jest.fn(() => ({
    models: { generateContent, countTokens },
  })),
}));

const { generateAIResponse, generateQuizQuestions } = await import("../services/ai.service.js");
const { summarizeLecture } = await import("../services/lectureSummary.service.js");
const { generateQuestionsController, summarizeController } = await import("../controllers/ai.controller.js");

const originalApiKey = process.env.GEMINI_API_KEY;
const originalModel = process.env.GEMINI_MODEL;

describe("AI response provider handling", () => {
  test("splits an oversized lecture into adjacent ranges and merges every part", async () => {
    countTokens.mockResolvedValueOnce({ totalTokens: 2992333 })
      .mockResolvedValueOnce({ totalTokens: 741600 })
      .mockResolvedValueOnce({ totalTokens: 800000 });
    for (const summary of ["First part", "Final part", "Combined"]) {
      generateContent.mockResolvedValueOnce({
        candidates: [{ finishReason: "STOP" }],
        usageMetadata: { promptTokensDetails: [{ modality: "VIDEO", tokenCount: 500 }] },
        text: JSON.stringify({ complete: true, summary }),
      });
    }
    const result = await summarizeLecture({ videoUrl: "https://youtu.be/Abc_123-456" });
    expect(result).toEqual({ source: "video", parts: 2, summary: "Combined" });
    const calls = generateContent.mock.calls.map(([request]) => request.contents);
    expect(calls[0][0].parts[0].videoMetadata).toEqual({ startOffset: "0s", endOffset: "7200s" });
    expect(calls[1][0].parts[0].videoMetadata).toEqual({ startOffset: "7200s" });
    expect(calls[2]).toMatch(/First part.*Final part/);
  });

  test("sends the full YouTube lecture without a playback offset or substitute notes", async () => {
    generateContent.mockResolvedValue({
      candidates: [{ finishReason: "STOP" }],
      usageMetadata: { promptTokensDetails: [{ modality: "VIDEO", tokenCount: 450 }] },
      text: JSON.stringify({ complete: true, summary: "## Walkthrough" }),
    });
    const result = await summarizeLecture({ videoUrl: "https://youtu.be/Abc_123-456?t=240", content: "Unrelated notes" });
    expect(result).toEqual({ source: "video", summary: "## Walkthrough" });
    const { parts } = generateContent.mock.calls[0][0].contents[0];
    expect(parts[0].fileData.fileUri).toBe("https://www.youtube.com/watch?v=Abc_123-456");
    expect(parts[1].text).not.toContain("Unrelated notes");
  });

  test.each([
    { candidates: [{ finishReason: "MAX_TOKENS" }] },
    { usageMetadata: undefined },
    { usageMetadata: { promptTokensDetails: [{ modality: "TEXT", tokenCount: 100 }] } },
    { text: JSON.stringify({ complete: false, summary: "A guess" }) },
  ])("rejects incomplete lecture analysis without a topic fallback", async overrides => {
    generateContent.mockResolvedValue({
      usageMetadata: { promptTokensDetails: [{ modality: "VIDEO", tokenCount: 100 }] },
      candidates: [{ finishReason: "STOP" }],
      text: JSON.stringify({ complete: true, summary: "A guess" }),
      ...overrides,
    });
    await expect(summarizeLecture({ videoUrl: "https://example.org/lecture.mp4", content: "Notes" })).rejects.toThrow();
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  test("unsupported players do not trigger a fabricated explanation", async () => {
    await expect(summarizeLecture({ videoUrl: "https://example.org/player", content: "Notes" })).rejects.toThrow("public YouTube");
    expect(generateContent).not.toHaveBeenCalled();
  });

  test("includes the end of a long written lesson", async () => {
    generateContent.mockResolvedValue({
      candidates: [{ finishReason: "STOP" }],
      text: JSON.stringify({ complete: true, summary: "## Example" }),
    });
    const result = await summarizeLecture({ content: "Study notes. ".repeat(3000) + "Final example" });
    expect(result.source).toBe("text");
    expect(generateContent.mock.calls[0][0].contents).toContain("Final example");
  });
  beforeEach(() => {
    process.env.GEMINI_API_KEY = "test-api-key";
    process.env.GEMINI_MODEL = "gemini-test-model";
    generateContent.mockReset();
    countTokens.mockReset().mockResolvedValue({ totalTokens: 1000 });
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }

    if (originalModel === undefined) {
      delete process.env.GEMINI_MODEL;
    } else {
      process.env.GEMINI_MODEL = originalModel;
    }
  });

  test.each(["explain pointer in breifly", "C", "An array stores elements of the same type in contiguous memory."])("summarizes %s", async text => {
    const summary = "## Key points\n\n- **Revision notes**";
    generateContent.mockResolvedValueOnce({ text: summary });
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const body = { text, courseTitle: "C Programming" };
    await summarizeController({ body }, res, error => { throw error; });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].data.summary).toBe(summary);
    expect(JSON.parse(generateContent.mock.calls[0][0].contents)).toEqual({ courseTitle: body.courseTitle, lessonOrTopic: text });
  });

  test("rejects whitespace before calling Gemini", async () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    await summarizeController({ body: { text: "   " } }, res, error => { throw error; });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(generateContent).not.toHaveBeenCalled();
  });

  test("returns the Gemini response text using the configured model", async () => {
    generateContent.mockResolvedValueOnce({ text: " A clear answer. " });

    await expect(
      generateAIResponse({ input: "Explain a concept." })
    ).resolves.toBe("A clear answer.");
    expect(generateContent).toHaveBeenCalledWith(expect.objectContaining({
      model: "gemini-test-model",
      contents: "Explain a concept.",
    }));
  });

  test("retries temporary quiz failures and returns the provider result", async () => {
    const question = {
      questionText: "What is 2 + 2?", questionType: "mcq", marks: 1,
      options: ["4", "5", "6", "7"].map(text => ({ text })),
      correctOptionIndex: 0, explanation: "Two pairs make four.",
    };
    generateContent.mockRejectedValueOnce({ status: 503 })
      .mockResolvedValueOnce({ text: JSON.stringify({ questions: [question] }) });
    await expect(generateQuizQuestions({ topic: "Addition", difficulty: "easy", numberOfQuestions: 1 }))
      .resolves.toMatchObject([question]);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  test("returns labeled C exercises after three failed attempts", async () => {
    for (let i = 0; i < 3; i++) generateContent.mockRejectedValueOnce({ status: 503 });
    const body = { topic: "Complete C Programming Course: Beginner to Advanced", difficulty: "medium", numberOfQuestions: 5 };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    await generateQuestionsController({ body }, res, error => { throw error; });
    expect(generateContent).toHaveBeenCalledTimes(3);
    const { data } = res.json.mock.calls[0][0];
    expect(data.source).toBe("local");
    expect(data.questions).toHaveLength(5);
    expect(data.questions[0].options[data.questions[0].correctOptionIndex].text).toBe("2");
  });

  test.each([
    {
      status: 401,
      expectedStatus: 502,
      expectedMessage: /authentication or access failed/,
    },
    {
      status: 429,
      expectedStatus: 429,
      expectedMessage: /rate limit or quota reached/,
    },
    {
      status: 404,
      expectedStatus: 502,
      expectedMessage: /model was not found or is unavailable/,
    },
  ])(
    "maps Gemini provider errors without throwing a secondary error ($status)",
    async ({ status, code, expectedStatus, expectedMessage }) => {
      const providerError = Object.assign(new Error("Gemini provider request failed"), {
        status,
        code,
      });
      generateContent.mockRejectedValueOnce(providerError);

      await expect(
        generateAIResponse({ input: "Explain a concept." })
      ).rejects.toMatchObject({
        statusCode: expectedStatus,
        message: expectedMessage,
      });
    }
  );
});
