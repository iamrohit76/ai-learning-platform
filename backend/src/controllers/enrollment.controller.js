
import {
  enrollStudent,
  getStudentEnrollments,
  getCourseEnrollment,
} from "../services/enrollment.service.js";
import { getAdminEnrollments } from "../services/adminEnrollment.service.js";

export const getAdminEnrollmentsController = async (req, res, next) => {
  try {
    const data = await getAdminEnrollments(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    return next(error);
  }
};

// ENROLL IN COURSE
export const enrollCourseController = async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const { courseId } = req.body;

    if (!courseId) {
      return res.status(400).json({
        success: false,
        message: "Course ID is required.",
      });
    }

    const enrollment = await enrollStudent(studentId, courseId);

    return res.status(201).json({
      success: true,
      message: "Successfully enrolled in the course.",
      data: enrollment,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    return next(error);
  }
};

// GET MY ENROLLED COURSES
export const getMyEnrollmentsController = async (req, res, next) => {
  try {
    const enrollments = await getStudentEnrollments(req.user.id);

    return res.status(200).json({
      success: true,
      count: enrollments.length,
      data: enrollments,
    });
  } catch (error) {
    return next(error);
  }
};

// CHECK COURSE ENROLLMENT
export const checkEnrollmentController = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    const enrollment = await getCourseEnrollment(
      req.user.id,
      courseId
    );

    return res.status(200).json({
      success: true,
      isEnrolled: Boolean(
        enrollment && enrollment.status === "active"
      ),
      data: enrollment,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    return next(error);
  }
};
