
import mongoose from "mongoose";

import Enrollment from "../models/Enrollment.js";
import Course from "../models/Course.js";
import User from "../models/User.js";
import { createNotification } from "./notification.service.js";
import { sendEnrollmentEmail } from "./email.service.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateObjectId = (id, fieldName) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError(`Invalid ${fieldName}.`, 400);
  }
};

// ENROLL STUDENT IN A COURSE
export const enrollStudent = async (studentId, courseId) => {
  validateObjectId(studentId, "student ID");
  validateObjectId(courseId, "course ID");

  const course = await Course.findById(courseId);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  // Only published courses can be enrolled in
  if (course.status !== "published") {
    throw createError(
      "This course is not available for enrollment.",
      400
    );
  }

  const existingEnrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
  });

  if (existingEnrollment) {
    if (existingEnrollment.status === "cancelled") {
      throw createError(
        "You were previously enrolled in this course. Please contact the administrator.",
        409
      );
    }

    throw createError(
      "You are already enrolled in this course.",
      409
    );
  }

  try {
    const enrollment = await Enrollment.create({
      student: studentId,
      course: courseId,
      status: "active",
    });

    // Notify instructor and send confirmation email to student (non-blocking)
    try {
      const student = await User.findById(studentId).select("name email").lean();
      if (course.instructor && course.instructor.toString() !== studentId.toString()) {
        await createNotification({
          recipient: course.instructor,
          sender: studentId,
          title: "New Course Enrollment",
          message: `${student?.name || "A student"} enrolled in "${course.title}".`,
          type: "course",
          relatedId: course._id,
          relatedModel: "Course",
        });
      }
      if (student?.email) {
        await sendEnrollmentEmail({
          email: student.email,
          name: student.name,
          courseTitle: course.title,
        });
      }
    } catch (notifyErr) {
      console.error("Enrollment notification/email error:", notifyErr.message);
    }

    return enrollment;
  } catch (error) {
    // Handle simultaneous duplicate enrollment requests
    if (error.code === 11000) {
      throw createError(
        "You are already enrolled in this course.",
        409
      );
    }

    throw error;
  }
};

// GET STUDENT ENROLLED COURSES
export const getStudentEnrollments = async (studentId) => {
  validateObjectId(studentId, "student ID");

  return Enrollment.find({
    student: studentId,
  })
    .populate({
      path: "course",
      select: "title description shortDescription thumbnail difficulty category status instructor",
      populate: { path: "instructor", select: "name" },
    })
    .sort({ enrolledAt: -1 });
};

// GET ENROLLMENT BY COURSE
export const getCourseEnrollment = async (studentId, courseId) => {
  validateObjectId(studentId, "student ID");
  validateObjectId(courseId, "course ID");

  return Enrollment.findOne({
    student: studentId,
    course: courseId,
  }).populate(
    "course",
    "title description thumbnail difficulty category status"
  );
};
