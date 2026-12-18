
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// CHECK INSTRUCTOR / ADMIN COURSE ACCESS
const checkCourseManagementAccess = (course, user) => {
  const isAdmin = user.role === "admin";
  const isOwner =
    course.instructor.toString() === user.id;

  if (!isAdmin && !isOwner) {
    throw createError(
      "You are not authorized to manage this course.",
      403
    );
  }
};

// CHECK STUDENT COURSE ACCESS
const checkStudentCourseAccess = async (course, module, lesson, user) => {
  if (
    user.role !== "student" ||
    course.status !== "published" ||
    !module.isPublished ||
    !lesson.isPublished
  ) {
    throw createError("Lesson not found.", 404);
  }

  const enrollment = await Enrollment.findOne({
    student: user.id,
    course: course._id,
    status: { $in: ["active", "completed"] },
  });

  if (!enrollment) {
    throw createError(
      "You are not enrolled in this course.",
      403
    );
  }
};

// CREATE LESSON
export const createLesson = async (moduleId, lessonData, user) => {
  const module = await Module.findById(moduleId);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  checkCourseManagementAccess(course, user);

  const lesson = await Lesson.create({
    ...lessonData,
    module: moduleId,
  });

  return lesson;
};

// GET LESSONS BY MODULE
export const getLessonsByModule = async (moduleId, user) => {
  const module = await Module.findById(moduleId);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  if (user.role === "student") {
    if (
      course.status !== "published" ||
      !module.isPublished
    ) {
      throw createError("Module not found.", 404);
    }

    const enrollment = await Enrollment.findOne({
      student: user.id,
      course: course._id,
      status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      throw createError(
        "You are not enrolled in this course.",
        403
      );
    }

    return Lesson.find({
      module: moduleId,
      isPublished: true,
    }).sort({ order: 1 });
  }

  checkCourseManagementAccess(course, user);

  return Lesson.find({ module: moduleId }).sort({ order: 1 });
};

// GET LESSON BY ID
export const getLessonById = async (lessonId, user) => {
  const lesson = await Lesson.findById(lessonId);

  if (!lesson) {
    throw createError("Lesson not found.", 404);
  }

  const module = await Module.findById(lesson.module);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  if (user.role === "student") {
    await checkStudentCourseAccess(
      course,
      module,
      lesson,
      user
    );
  } else {
    checkCourseManagementAccess(course, user);
  }

  return lesson;
};

// UPDATE LESSON
export const updateLesson = async (lessonId, lessonData, user) => {
  const lesson = await Lesson.findById(lessonId);

  if (!lesson) {
    throw createError("Lesson not found.", 404);
  }

  const module = await Module.findById(lesson.module);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  checkCourseManagementAccess(course, user);

  Object.assign(lesson, lessonData);
  await lesson.save();

  return lesson;
};

// DELETE LESSON
export const deleteLesson = async (lessonId, user) => {
  const lesson = await Lesson.findById(lessonId);

  if (!lesson) {
    throw createError("Lesson not found.", 404);
  }

  const module = await Module.findById(lesson.module);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  checkCourseManagementAccess(course, user);

  await lesson.deleteOne();

  return { message: "Lesson deleted successfully." };
};
