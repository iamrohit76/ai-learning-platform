
import Course from "../models/Course.js";

const authorizeCourseInstructor = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    if (!courseId) {
      return res.status(400).json({
        success: false,
        message: "Course ID is required",
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    // Admin can manage every course.
    if (req.user.role === "admin") {
      req.course = course;
      return next();
    }

    // Instructors can manage only their own courses.
    if (
      req.user.role === "instructor" &&
      course.instructor.toString() === req.user._id.toString()
    ) {
      req.course = course;
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "You are not authorized to manage this course",
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    next(error);
  }
};

export default authorizeCourseInstructor;
