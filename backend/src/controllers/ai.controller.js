
import mongoose from "mongoose";

import {
  generateSummary,
  explainTopic,
  generateQuizQuestions,
  answerCourseQuestion,
  answerWithConversationContext,
} from "../services/ai.service.js";

import {
  summarizeSchema,
  explainTopicSchema,
  generateQuestionsSchema,
  answerCourseQuestionSchema,
  sendConversationMessageSchema,
} from "../validators/ai.validator.js";

import {
  createConversation,
  getStudentConversations,
  getConversationById,
  archiveConversation,
  addConversationExchange,
} from "../services/aiConversation.service.js";

import LearningMaterial from "../models/LearningMaterial.js";
import Enrollment from "../models/Enrollment.js";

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

// Answer student question using enrolled course material
export const answerCourseQuestionController = async (
  req,
  res,
  next
) => {
  try {
    const validation = answerCourseQuestionSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => issue.message),
      });
    }

    const { question, materialId } = validation.data;

    const material = await LearningMaterial.findOne({
      _id: materialId,
      isPublished: true,
    })
      .select("course extractedText title")
      .lean();

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Published learning material not found.",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: material.course,
      status: { $in: ["active", "completed"] },
    }).lean();

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course.",
      });
    }

    if (!material.extractedText?.trim()) {
      return res.status(400).json({
        success: false,
        message: "No readable text is available in this material.",
      });
    }

    const answer = await answerCourseQuestion({
      question,
      content: material.extractedText,
    });

    return res.status(200).json({
      success: true,
      message: "AI answer generated successfully",
      data: {
        material: {
          id: material._id,
          title: material.title,
        },
        question,
        answer,
      },
    });
  } catch (error) {
    next(error);
  }
};

// CREATE AI CONVERSATION
export const createConversationController = async (req, res, next) => {
  try {
    const { courseId, title } = req.body;

    if (
      courseId !== undefined &&
      !mongoose.isValidObjectId(courseId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID.",
      });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 150)
    ) {
      return res.status(400).json({
        success: false,
        message: "Title must contain 1 to 150 characters.",
      });
    }

    if (courseId) {
      const enrollment = await Enrollment.findOne({
        student: req.user.id,
        course: courseId,
        status: { $in: ["active", "completed"] },
      }).lean();

      if (!enrollment) {
        return res.status(403).json({
          success: false,
          message: "You are not enrolled in this course.",
        });
      }
    }

    const conversation = await createConversation({
      studentId: req.user.id,
      courseId: courseId || null,
      title: title?.trim() || "New AI Conversation",
    });

    return res.status(201).json({
      success: true,
      message: "AI conversation created successfully",
      data: { conversation },
    });
  } catch (error) {
    next(error);
  }
};

// GET STUDENT CONVERSATIONS
export const getStudentConversationsController = async (
  req,
  res,
  next
) => {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 10;

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination values.",
      });
    }

    const result = await getStudentConversations({
      studentId: req.user.id,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "AI conversations fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// GET SINGLE AI CONVERSATION
export const getConversationByIdController = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await getConversationById({
      conversationId: id,
      studentId: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: "AI conversation fetched successfully",
      data: { conversation },
    });
  } catch (error) {
    next(error);
  }
};

// ARCHIVE AI CONVERSATION
export const archiveConversationController = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    await archiveConversation({
      conversationId: id,
      studentId: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: "AI conversation archived successfully",
    });
  } catch (error) {
    next(error);
  }
};

// SEND MESSAGE AND SAVE AI RESPONSE
export const sendConversationMessageController = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const validation = sendConversationMessageSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const { question, materialId } = validation.data;

    // Verify conversation ownership and availability.
    const conversation = await getConversationById({
      conversationId: id,
      studentId: req.user.id,
    });

    let material;

    // Find explicitly selected material, or choose from conversation course.
    if (materialId) {
      material = await LearningMaterial.findOne({
        _id: materialId,
        isPublished: true,
      })
        .select("course extractedText title")
        .lean();
    } else if (conversation.course?._id || conversation.course) {
      material = await LearningMaterial.findOne({
        course: conversation.course._id || conversation.course,
        isPublished: true,
      })
        .select("course extractedText title")
        .sort({ createdAt: -1 })
        .lean();
    } else {
      return res.status(400).json({
        success: false,
        message: "Please provide a learning material ID for this conversation.",
      });
    }

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Published learning material not found.",
      });
    }

    // A course conversation cannot use material from another course.
    const conversationCourseId =
      conversation.course?._id || conversation.course;

    if (
      conversationCourseId &&
      conversationCourseId.toString() !== material.course.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "This material does not belong to the conversation course.",
      });
    }

    // Verify student enrollment.
    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: material.course,
      status: { $in: ["active", "completed"] },
    }).lean();

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course.",
      });
    }

    if (!material.extractedText?.trim()) {
      return res.status(400).json({
        success: false,
        message: "No readable text is available in this material.",
      });
    }

    // Retrieve the latest 20 previous messages.
    const history = Array.isArray(conversation.messages)
      ? conversation.messages.slice(-20).map((message) => ({
          role: message.role,
          content: message.content,
        }))
      : [];

    // Generate an answer using learning material and conversation history.
    const answer = await answerWithConversationContext({
      question,
      content: material.extractedText,
      history,
    });

    // Save the new question and AI answer.
    const updatedConversation = await addConversationExchange({
      conversationId: id,
      studentId: req.user.id,
      question,
      answer,
      materialId: material._id,
    });

    return res.status(200).json({
      success: true,
      message: "Message and AI response saved successfully",
      data: {
        conversationId: updatedConversation._id,
        material: {
          id: material._id,
          title: material.title,
        },
        question,
        answer,
      },
    });
  } catch (error) {
    next(error);
  }
};
