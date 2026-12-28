
import mongoose from "mongoose";
import Enrollment from "../models/Enrollment.js";

import {
  markLessonCompleted,
  getCourseProgress,
  getStudentLessonProgress,
  getStudentProgressDashboard,
  getStudentLearningHistory,
  recordLessonWatchTime,
} from "../services/progress.service.js";

// MARK LESSON AS COMPLETED
export const markLessonCompletedController = async (req, res, next) => {
  try {
    const { lessonId } = req.params;
    const studentId = req.user.id;

    const progress = await markLessonCompleted(studentId, lessonId);

    return res.status(200).json({
      success: true,
      message: "Lesson marked as completed successfully.",
      data: progress,
    });
  } catch (error) {
    next(error);
  }
};

export const recordLessonWatchTimeController = async (req, res, next) => {
  try {
    const progress = await recordLessonWatchTime({
      studentId: req.user.id,
      lessonId: req.params.lessonId,
      seconds: req.body?.seconds,
    });
    return res.status(200).json({
      success: true,
      data: { watchedSeconds: progress.watchedSeconds },
    });
  } catch (error) {
    return next(error);
  }
};

// GET COURSE PROGRESS
export const getCourseProgressController = async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const { courseId } = req.params;

    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID.",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course.",
      });
    }

    const progress = await getCourseProgress(studentId, courseId);

    return res.status(200).json({
      success: true,
      data: progress,
    });
  } catch (error) {
    next(error);
  }
};

// GET STUDENT LESSON PROGRESS
export const getStudentLessonProgressController = async (
  req,
  res,
  next
) => {
  try {
    const studentId = req.user.id;
    const { courseId } = req.params;

    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID.",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course.",
      });
    }

    const progress = await getStudentLessonProgress(
      studentId,
      courseId
    );

    return res.status(200).json({
      success: true,
      data: progress,
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentProgressDashboardController = async (
  req,
  res,
  next
) => {
  try {
    const data = await getStudentProgressDashboard(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

export const getStudentLearningHistoryController = async (
  req,
  res,
  next
) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination values.",
      });
    }

    const data = await getStudentLearningHistory({
      studentId: req.user.id,
      page,
      limit,
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};
