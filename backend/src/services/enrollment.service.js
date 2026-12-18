
import Enrollment from "../models/Enrollment.js";
import Course from "../models/Course.js";

// ENROLL STUDENT IN A COURSE
export const enrollStudent = async (studentId, courseId) => {
  const course = await Course.findById(courseId);

  if (!course) {
    throw new Error("Course not found.");
  }

  // Only published courses can be enrolled in
  if (course.status !== "published") {
    throw new Error("This course is not available for enrollment.");
  }

  // Prevent duplicate enrollment
  const existingEnrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
  });

  if (existingEnrollment) {
    if (existingEnrollment.status === "cancelled") {
      throw new Error(
        "You were previously enrolled in this course. Please contact the administrator."
      );
    }

    throw new Error("You are already enrolled in this course.");
  }

  const enrollment = await Enrollment.create({
    student: studentId,
    course: courseId,
    status: "active",
  });

  return enrollment;
};

// GET STUDENT ENROLLED COURSES
export const getStudentEnrollments = async (studentId) => {
  return Enrollment.find({
    student: studentId,
  })
    .populate({
      path: "course",
      select: "title description thumbnail difficulty category status",
    })
    .sort({ enrolledAt: -1 });
};

// GET ENROLLMENT BY COURSE
export const getCourseEnrollment = async (studentId, courseId) => {
  return Enrollment.findOne({
    student: studentId,
    course: courseId,
  }).populate(
    "course",
    "title description thumbnail difficulty category status"
  );
};
