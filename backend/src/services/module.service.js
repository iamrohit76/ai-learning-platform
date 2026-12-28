
import Module from "../models/Module.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Lesson from "../models/Lesson.js";
import LearningMaterial from "../models/LearningMaterial.js";
import { reorderOrderedRecords } from "../utils/reorderOrderedRecords.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// CHECK COURSE MANAGEMENT ACCESS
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

// CHECK STUDENT ENROLLMENT
const checkStudentEnrollment = async (course, user) => {
  if (course.status !== "published") {
    throw createError("Course not found.", 404);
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

// CREATE MODULE
export const createModule = async (courseId, moduleData, user) => {
  const course = await Course.findById(courseId);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  checkCourseManagementAccess(course, user);

  const module = await Module.create({
    ...moduleData,
    course: courseId,
  });

  return module;
};

// GET MODULES BY COURSE
export const getModulesByCourse = async (courseId, user) => {
  const course = await Course.findById(courseId);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  if (user.role === "student") {
    await checkStudentEnrollment(course, user);

    return Module.find({
      course: courseId,
      isPublished: true,
    }).sort({ order: 1 });
  }

  checkCourseManagementAccess(course, user);

  return Module.find({
    course: courseId,
  }).sort({ order: 1 });
};

// GET MODULE BY ID
export const getModuleById = async (moduleId, user) => {
  const module = await Module.findById(moduleId).populate({
    path: "course",
    select: "title instructor status",
  });

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = module.course;

  if (!course) {
    throw createError("Course not found.", 404);
  }

  if (user.role === "student") {
    await checkStudentEnrollment(course, user);

    if (!module.isPublished) {
      throw createError("Module not found.", 404);
    }
  } else {
    checkCourseManagementAccess(course, user);
  }

  return module;
};

// UPDATE MODULE
export const updateModule = async (moduleId, moduleData, user) => {
  const module = await Module.findById(moduleId);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  checkCourseManagementAccess(course, user);

  if (moduleData.order !== undefined && moduleData.order !== module.order) {
    const modules = await Module.find({ course: course._id })
      .sort({ order: 1 })
      .lean();
    await reorderOrderedRecords({
      Model: Module,
      scope: { course: course._id },
      records: modules,
      movedId: module._id,
      nextOrder: moduleData.order,
    });
    module.order = moduleData.order;
  }

  const updateData = { ...moduleData };
  delete updateData.order;
  Object.assign(module, updateData);
  await module.save();

  return module;
};

// DELETE MODULE
export const deleteModule = async (moduleId, user) => {
  const module = await Module.findById(moduleId);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  checkCourseManagementAccess(course, user);

  const [hasLessons, hasMaterials] = await Promise.all([
    Lesson.exists({ module: module._id }),
    LearningMaterial.exists({ module: module._id }),
  ]);
  if (hasLessons || hasMaterials) {
    throw createError(
      "Modules with lessons or learning materials cannot be deleted. Remove their content first.",
      409
    );
  }

  await module.deleteOne();

  return { message: "Module deleted successfully." };
};
