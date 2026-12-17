
import {
  createLesson,
  getLessonsByModule,
  getLessonById,
  updateLesson,
  deleteLesson,
} from "../services/lesson.service.js";

import {
  createLessonSchema,
  updateLessonSchema,
} from "../validators/lesson.validator.js";

// Create Lesson
export const createLessonController = async (req, res, next) => {
  try {
    const validation = createLessonSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const lesson = await createLesson(
      req.params.moduleId,
      validation.data,
      req.user
    );

    return res.status(201).json({
      success: true,
      message: "Lesson created successfully",
      data: lesson,
    });
  } catch (error) {
    next(error);
  }
};

// Get All Lessons of a Module
export const getLessonsByModuleController = async (
  req,
  res,
  next
) => {
  try {
    const lessons = await getLessonsByModule(
      req.params.moduleId,
      req.user
    );

    return res.status(200).json({
      success: true,
      count: lessons.length,
      data: lessons,
    });
  } catch (error) {
    next(error);
  }
};

// Get Lesson By ID
export const getLessonByIdController = async (req, res, next) => {
  try {
    const lesson = await getLessonById(
      req.params.id,
      req.user
    );

    return res.status(200).json({
      success: true,
      data: lesson,
    });
  } catch (error) {
    next(error);
  }
};

// Update Lesson
export const updateLessonController = async (req, res, next) => {
  try {
    const validation = updateLessonSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const lesson = await updateLesson(
      req.params.id,
      validation.data,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Lesson updated successfully",
      data: lesson,
    });
  } catch (error) {
    next(error);
  }
};

// Delete Lesson
export const deleteLessonController = async (req, res, next) => {
  try {
    const result = await deleteLesson(
      req.params.id,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
