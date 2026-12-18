
import {
  enrollStudent,
  getStudentEnrollments,
  getCourseEnrollment,
} from "../services/enrollment.service.js";

// ENROLL IN COURSE
export const enrollCourseController = async (req, res) => {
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
    const statusCode =
      error.message === "Course not found." ? 404 :
      error.message.includes("already enrolled") ||
      error.message.includes("previously enrolled") ? 409 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Unable to enroll in course.",
    });
  }
};

// GET MY ENROLLED COURSES
export const getMyEnrollmentsController = async (req, res) => {
  try {
    const enrollments = await getStudentEnrollments(req.user.id);

    return res.status(200).json({
      success: true,
      count: enrollments.length,
      data: enrollments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Unable to fetch enrollments.",
    });
  }
};

// CHECK COURSE ENROLLMENT
export const checkEnrollmentController = async (req, res) => {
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
    return res.status(500).json({
      success: false,
      message: error.message || "Unable to check enrollment.",
    });
  }
};
