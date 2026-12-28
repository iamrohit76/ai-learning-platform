import mongoose from "mongoose";
import {
  getAdminQuizzes,
  getAdminQuizMonitoringDetail,
} from "../services/adminQuiz.service.js";
import {
  getAdminAIDrafts,
  getAdminAIDraftById,
  reviewAIDraft,
} from "../services/aiContentAdmin.service.js";
import { isCloudinaryConfigured } from "../services/cloudinaryImage.service.js";
import { isEmailConfigured } from "../services/email.service.js";
import {
  adminQuizListSchema,
  adminAIContentListSchema,
  reviewAIContentSchema,
} from "../validators/admin.validator.js";

export const getAdminQuizzesController = async (req, res, next) => {
  try {
    const validation = adminQuizListSchema.safeParse(req.query);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz monitoring filters.",
        errors: validation.error.issues,
      });
    }

    const result = await getAdminQuizzes(validation.data);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const getAdminQuizDetailController = async (req, res, next) => {
  try {
    const result = await getAdminQuizMonitoringDetail(req.params.id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const getAdminAIDraftsController = async (req, res, next) => {
  try {
    const validation = adminAIContentListSchema.safeParse(req.query);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid AI content filters.",
        errors: validation.error.issues,
      });
    }

    const result = await getAdminAIDrafts(validation.data);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const getAdminAIDraftByIdController = async (req, res, next) => {
  try {
    const draft = await getAdminAIDraftById(req.params.id);
    return res.status(200).json({ success: true, data: { draft } });
  } catch (error) {
    return next(error);
  }
};

export const reviewAdminAIDraftController = async (req, res, next) => {
  try {
    const validation = reviewAIContentSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0]?.message || "Invalid review payload.",
        errors: validation.error.issues,
      });
    }

    const draft = await reviewAIDraft(
      req.params.id,
      req.user.id,
      validation.data
    );
    return res.status(200).json({
      success: true,
      message: `AI content draft ${validation.data.action === "approve" ? "approved" : "rejected"} successfully.`,
      data: { draft },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminSystemInfoController = async (req, res) => {
  const readyStates = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  return res.status(200).json({
    success: true,
    data: {
      environment: process.env.NODE_ENV || "development",
      databaseStatus: readyStates[mongoose.connection.readyState] || "unknown",
      cloudinaryConfigured: isCloudinaryConfigured(),
      emailConfigured: isEmailConfigured(),
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
      timestamp: new Date().toISOString(),
    },
  });
};
