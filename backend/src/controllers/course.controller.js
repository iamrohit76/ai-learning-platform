
import {
  createCourse,
  getCourses,
  getCourseById,
  getPublishedCourseCurriculum,
  uploadCourseThumbnail,
  updateCourse,
  deleteCourse,
  getAdminCourseOverview,
  reviewCourse,
} from "../services/course.service.js";

import {
  createCourseSchema,
  updateCourseSchema,
} from "../validators/course.validator.js";
import { reviewCourseSchema } from "../validators/admin.validator.js";

// Create Course
export const createCourseController = async (req, res, next) => {
  try {
    const validation = createCourseSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const course = await createCourse(validation.data, req.user.id);

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// Get All Courses
export const getCoursesController = async (req, res, next) => {
  try {
    const result = await getCourses(req.query, req.user);

    return res.status(200).json({
      success: true,
      data: result.courses,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// Get Course By ID
export const getCourseByIdController = async (req, res, next) => {
  try {
    const course = await getCourseById(req.params.id, req.user);

    return res.status(200).json({
      success: true,
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

export const getPublishedCourseCurriculumController = async (req, res, next) => {
  try {
    const curriculum = await getPublishedCourseCurriculum(req.params.id);
    return res.status(200).json({ success: true, data: curriculum });
  } catch (error) {
    next(error);
  }
};

export const uploadCourseThumbnailController = async (req, res, next) => {
  try {
    const course = await uploadCourseThumbnail(req.params.id, req.file, req.user);
    return res.status(200).json({
      success: true,
      message: "Course thumbnail uploaded successfully.",
      data: course,
    });
  } catch (error) {
    return next(error);
  }
};

// Update Course
export const updateCourseController = async (req, res, next) => {
  try {
    const validation = updateCourseSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const course = await updateCourse(
      req.params.id,
      validation.data,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Course updated successfully",
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// Delete Course
export const deleteCourseController = async (req, res, next) => {
  try {
    const result = await deleteCourse(req.params.id, req.user);

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

// Course Full Overview (Modules, Lessons, Enrollments, Review History)
export const getAdminCourseOverviewController = async (req, res, next) => {
  try {
    const result = await getAdminCourseOverview(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// Admin Course Approval / Rejection / Archive / Restore
export const reviewCourseController = async (req, res, next) => {
  try {
    const validation = reviewCourseSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0]?.message || "Validation failed",
        errors: validation.error.issues,
      });
    }

    const course = await reviewCourse(
      req.params.id,
      req.user.id,
      validation.data
    );

    const actionLabels = {
      approve: "approved and published",
      reject: "rejected",
      archive: "archived",
      restore: "restored and published",
    };

    return res.status(200).json({
      success: true,
      message: `Course ${actionLabels[validation.data.action]} successfully.`,
      data: course,
    });
  } catch (error) {
    return next(error);
  }
};
