
import Module from "../models/Module.js";
import Course from "../models/Course.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Create Module
export const createModule = async (courseId, moduleData, user) => {
  const course = await Course.findById(courseId);

  if (!course) {
    throw createError("Course not found", 404);
  }

  const isAdmin = user.role === "admin";
  const isOwner =
    course.instructor.toString() === user._id.toString();

  if (!isAdmin && !isOwner) {
    throw createError(
      "You are not authorized to manage this course",
      403
    );
  }

  const module = await Module.create({
    ...moduleData,
    course: courseId,
  });

  return module;
};

// Get Modules by Course
export const getModulesByCourse = async (courseId, user) => {
  const course = await Course.findById(courseId);

  if (!course) {
    throw createError("Course not found", 404);
  }

  const isAdmin = user.role === "admin";
  const isOwner =
    course.instructor.toString() === user._id.toString();

  if (!isAdmin && !isOwner) {
    throw createError(
      "You are not authorized to view these modules",
      403
    );
  }

  return Module.find({ course: courseId }).sort({ order: 1 });
};

// Get Module by ID
export const getModuleById = async (moduleId, user) => {
  const module = await Module.findById(moduleId).populate({
    path: "course",
    select: "title instructor",
  });

  if (!module) {
    throw createError("Module not found", 404);
  }

  const isAdmin = user.role === "admin";
  const isOwner =
    module.course.instructor.toString() === user._id.toString();

  if (!isAdmin && !isOwner) {
    throw createError(
      "You are not authorized to view this module",
      403
    );
  }

  return module;
};

// Update Module
export const updateModule = async (moduleId, moduleData, user) => {
  const module = await Module.findById(moduleId);

  if (!module) {
    throw createError("Module not found", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found", 404);
  }

  const isAdmin = user.role === "admin";
  const isOwner =
    course.instructor.toString() === user._id.toString();

  if (!isAdmin && !isOwner) {
    throw createError(
      "You are not authorized to update this module",
      403
    );
  }

  Object.assign(module, moduleData);
  await module.save();

  return module;
};

// Delete Module
export const deleteModule = async (moduleId, user) => {
  const module = await Module.findById(moduleId);

  if (!module) {
    throw createError("Module not found", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found", 404);
  }

  const isAdmin = user.role === "admin";
  const isOwner =
    course.instructor.toString() === user._id.toString();

  if (!isAdmin && !isOwner) {
    throw createError(
      "You are not authorized to delete this module",
      403
    );
  }

  await module.deleteOne();

  return { message: "Module deleted successfully" };
};
