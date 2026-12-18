
import Enrollment from "../models/Enrollment.js";
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";

import {
  markLessonCompleted,
  getCourseProgress,
  getStudentLessonProgress,
} from "../services/progress.service.js";

// MARK LESSON AS COMPLETED
export const markLessonCompletedController = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const studentId = req.user.id;

    // Verify lesson exists
    const lesson = await Lesson.findById(lessonId);

    if (!lesson || !lesson.isPublished) {
      return res.status(404).json({
        success: false,
        message: "Published lesson not found.",
      });
    }

    // Find the module and course
    const module = await Module.findById(lesson.module);

    if (!module || !module.isPublished) {
      return res.status(404).json({
        success: false,
        message: "Published module not found.",
      });
    }

    // Verify student enrollment BEFORE creating progress
    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: module.course,
      status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course.",
      });
    }

    const progress = await markLessonCompleted(studentId, lessonId);

    return res.status(200).json({
      success: true,
      message: "Lesson marked as completed successfully.",
      data: progress,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Unable to update lesson progress.",
    });
  }
};

// GET COURSE PROGRESS
export const getCourseProgressController = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { courseId } = req.params;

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
    return res.status(400).json({
      success: false,
      message: error.message || "Unable to fetch course progress.",
    });
  }
};

// GET STUDENT LESSON PROGRESS
export const getStudentLessonProgressController = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { courseId } = req.params;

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
    return res.status(400).json({
      success: false,
      message: error.message || "Unable to fetch lesson progress.",
    });
  }
};
