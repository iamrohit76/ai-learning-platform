
import {
  generateSummary,
  explainTopic,
  generateQuizQuestions,
} from "../services/ai.service.js";

import {
  summarizeSchema,
  explainTopicSchema,
  generateQuestionsSchema,
} from "../validators/ai.validator.js";

// Generate document summary
export const summarizeController = async (req, res, next) => {
  try {
    const validation = summarizeSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => issue.message),
      });
    }

    const summary = await generateSummary(validation.data.text);

    return res.status(200).json({
      success: true,
      message: "Summary generated successfully",
      data: { summary },
    });
  } catch (error) {
    next(error);
  }
};

// Explain a topic using AI
export const explainTopicController = async (req, res, next) => {
  try {
    const validation = explainTopicSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => issue.message),
      });
    }

    const { topic, content } = validation.data;

    const explanation = await explainTopic(topic, content);

    return res.status(200).json({
      success: true,
      message: "Topic explained successfully",
      data: { explanation },
    });
  } catch (error) {
    next(error);
  }
};

// Generate quiz questions using AI
export const generateQuestionsController = async (req, res, next) => {
  try {
    const validation = generateQuestionsSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => issue.message),
      });
    }

    const questions = await generateQuizQuestions(validation.data);

    return res.status(200).json({
      success: true,
      message: "Quiz questions generated successfully",
      data: {
        questions,
        totalQuestions: questions.length,
      },
    });
  } catch (error) {
    next(error);
  }
};
