
import { v2 as cloudinary } from "cloudinary";

import LearningMaterial from "../models/LearningMaterial.js";
import Course from "../models/Course.js";
import Module from "../models/Module.js";
import Lesson from "../models/Lesson.js";
import Enrollment from "../models/Enrollment.js";

import {
  extractDocumentText,
} from "./document-processing.service.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Check course ownership
const checkCourseAccess = async (course, user) => {
  const isAdmin = user.role === "admin";

  const isOwner =
    course.instructor.toString() === String(user.id ?? user._id);

  if (user.role === "student") {
    if (course.status !== "published") {
      throw createError("Course not found", 404);
    }

    const enrollment = await Enrollment.exists({
      student: String(user.id ?? user._id),
      course: course._id,
      status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      throw createError("You are not enrolled in this course.", 403);
    }
    return;
  }

  if (!isAdmin && !isOwner) {
    throw createError(
      "You are not authorized to manage this course",
      403
    );
  }
};

// Upload file buffer to Cloudinary
const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "ai-learning-platform/materials",
        resource_type: "raw",
        type: "authenticated",
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    uploadStream.end(file.buffer);
  });
};

// Create Learning Material
export const createMaterial = async (
  materialData,
  file,
  user
) => {
  if (!file) {
    throw createError("Please upload a file", 400);
  }

  const course = await Course.findById(materialData.courseId);

  if (!course) {
    throw createError("Course not found", 404);
  }

  await checkCourseAccess(course, user);

  // Validate module belongs to the selected course.
  if (materialData.moduleId) {
    const module = await Module.findOne({
      _id: materialData.moduleId,
      course: materialData.courseId,
    });

    if (!module) {
      throw createError(
        "Module does not belong to this course",
        400
      );
    }
  }

  // Validate lesson belongs to the selected module.
  if (materialData.lessonId) {
    if (!materialData.moduleId) {
      throw createError(
        "Module ID is required when a lesson ID is provided",
        400
      );
    }

    const lesson = await Lesson.findOne({
      _id: materialData.lessonId,
      module: materialData.moduleId,
    });

    if (!lesson) {
      throw createError(
        "Lesson does not belong to this module",
        400
      );
    }
  }

  // Extract text before uploading to Cloudinary.
  const extractedText = await extractDocumentText(file);

  // Protect MongoDB document size.
  if (Buffer.byteLength(extractedText, "utf8") > 1024 * 1024) {
    throw createError(
      "Extracted document text exceeds the 1 MB limit",
      413
    );
  }

  // Upload original file to Cloudinary.
  const uploadedFile = await uploadToCloudinary(file);

  try {
    const material = await LearningMaterial.create({
      title: materialData.title,
      description: materialData.description,
      course: materialData.courseId,
      module: materialData.moduleId || null,
      lesson: materialData.lessonId || null,
      uploadedBy: user._id,
      fileUrl: "",
      publicId: uploadedFile.public_id,
      deliveryType: "authenticated",
      fileName: file.originalname,
      fileType: file.originalname.split(".").pop().toLowerCase(),
      fileSize: file.size,
      extractedText,
      isPublished: materialData.isPublished,
    });

    return material;
  } catch (error) {
    // Remove Cloudinary file if MongoDB save fails.
    await cloudinary.uploader.destroy(uploadedFile.public_id, {
      resource_type: "raw",
      type: "authenticated",
    });

    throw error;
  }
};

export const updateMaterial = async (materialId, materialData, user) => {
  if (!["instructor", "admin"].includes(user.role)) {
    throw createError("You are not authorized to manage learning materials.", 403);
  }

  const material = await LearningMaterial.findById(materialId);
  if (!material) {
    throw createError("Learning material not found.", 404);
  }

  const course = await Course.findById(material.course);
  if (!course) {
    throw createError("Course not found.", 404);
  }

  await checkCourseAccess(course, user);
  Object.assign(material, materialData);
  await material.save();
  return material;
};

// Get Learning Materials by Course
export const getMaterialsByCourse = async (courseId, user) => {
  const course = await Course.findById(courseId);

  if (!course) {
    throw createError("Course not found", 404);
  }

  await checkCourseAccess(course, user);

  let filter = { course: courseId };
  if (user.role === "student") {
    const publishedModules = await Module.find({
      course: courseId,
      isPublished: true,
    }).select("_id").lean();
    const moduleIds = publishedModules.map((module) => module._id);
    const publishedLessons = moduleIds.length
      ? await Lesson.find({
          module: { $in: moduleIds },
          isPublished: true,
        }).select("_id").lean()
      : [];
    const lessonIds = publishedLessons.map((lesson) => lesson._id);

    filter = {
      ...filter,
      isPublished: true,
      $or: [
        { module: null, lesson: null },
        { module: { $in: moduleIds }, lesson: null },
        { module: { $in: moduleIds }, lesson: { $in: lessonIds } },
      ],
    };
  }

  const materials = await LearningMaterial.find(filter)
    .populate("module", "title order")
    .populate("lesson", "title order")
    .populate("uploadedBy", "name email")
    .sort({ createdAt: -1 })
    .lean();

  const expiresAt = Math.floor(Date.now() / 1000) + 5 * 60;
  return materials.map((material) => ({
    ...material,
    fileUrl: cloudinary.utils.private_download_url(
      material.publicId,
      material.fileType,
      {
        resource_type: "raw",
        type: material.deliveryType || "upload",
        expires_at: expiresAt,
      }
    ),
  }));
};

// Delete Learning Material
export const deleteMaterial = async (materialId, user) => {
  if (!["instructor", "admin"].includes(user.role)) {
    throw createError("You are not authorized to manage learning materials.", 403);
  }

  const material = await LearningMaterial.findById(materialId);

  if (!material) {
    throw createError("Learning material not found", 404);
  }

  const course = await Course.findById(material.course);

  if (!course) {
    throw createError("Course not found", 404);
  }

  await checkCourseAccess(course, user);

  await cloudinary.uploader.destroy(material.publicId, {
    resource_type: "raw",
    type: material.deliveryType || "upload",
  });

  await material.deleteOne();

  return {
    message: "Learning material deleted successfully",
  };
};
