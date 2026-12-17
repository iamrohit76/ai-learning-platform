
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";
import Course from "../models/Course.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const checkCourseAccess = (course, user) => {
  const isAdmin = user.role === "admin";
  const isOwner =
    course.instructor.toString() === user._id.toString();

  if (!isAdmin && !isOwner) {
    throw createError(
      "You are not authorized to manage this course",
      403
    );
  }
};

// Create Lesson
export const createLesson = async (moduleId, lessonData, user) => {
  const module = await Module.findById(moduleId);

  if (!module) {
    throw createError("Module not found", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found", 404);
  }

  checkCourseAccess(course, user);

  const lesson = await Lesson.create({
    ...lessonData,
    module: moduleId,
  });

  return lesson;
};

// Get Lessons by Module
export const getLessonsByModule = async (moduleId, user) => {
  const module = await Module.findById(moduleId);

  if (!module) {
    throw createError("Module not found", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found", 404);
  }

  checkCourseAccess(course, user);

  return Lesson.find({ module: moduleId }).sort({ order: 1 });
};

// Get Lesson by ID
export const getLessonById = async (lessonId, user) => {
  const lesson = await Lesson.findById(lessonId).populate({
    path: "module",
    select: "title course",
    populate: {
      path: "course",
      select: "title instructor",
    },
  });

  if (!lesson) {
    throw createError("Lesson not found", 404);
  }

  const course = lesson.module.course;

  checkCourseAccess(course, user);

  return lesson;
};

// Update Lesson
export const updateLesson = async (lessonId, lessonData, user) => {
  const lesson = await Lesson.findById(lessonId);

  if (!lesson) {
    throw createError("Lesson not found", 404);
  }

  const module = await Module.findById(lesson.module);

  if (!module) {
    throw createError("Module not found", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found", 404);
  }

  checkCourseAccess(course, user);

  Object.assign(lesson, lessonData);
  await lesson.save();

  return lesson;
};

// Delete Lesson
export const deleteLesson = async (lessonId, user) => {
  const lesson = await Lesson.findById(lessonId);

  if (!lesson) {
    throw createError("Lesson not found", 404);
  }

  const module = await Module.findById(lesson.module);

  if (!module) {
    throw createError("Module not found", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found", 404);
  }

  checkCourseAccess(course, user);

  await lesson.deleteOne();

  return { message: "Lesson deleted successfully" };
};
