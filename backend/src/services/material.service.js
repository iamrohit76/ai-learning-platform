
import { v2 as cloudinary } from "cloudinary";

import LearningMaterial from "../models/LearningMaterial.js";
import Course from "../models/Course.js";
import Module from "../models/Module.js";
import Lesson from "../models/Lesson.js";

import {
  extractDocumentText,
} from "./document-processing.service.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Check course ownership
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

// Upload file buffer to Cloudinary
const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "ai-learning-platform/materials",
        resource_type: "raw",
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

  checkCourseAccess(course, user);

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
      fileUrl: uploadedFile.secure_url,
      publicId: uploadedFile.public_id,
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
    });

    throw error;
  }
};

// Get Learning Materials by Course
export const getMaterialsByCourse = async (courseId, user) => {
  const course = await Course.findById(courseId);

  if (!course) {
    throw createError("Course not found", 404);
  }

  checkCourseAccess(course, user);

  return LearningMaterial.find({ course: courseId })
    .populate("module", "title order")
    .populate("lesson", "title order")
    .populate("uploadedBy", "name email")
    .sort({ createdAt: -1 });
};

// Delete Learning Material
export const deleteMaterial = async (materialId, user) => {
  const material = await LearningMaterial.findById(materialId);

  if (!material) {
    throw createError("Learning material not found", 404);
  }

  const course = await Course.findById(material.course);

  if (!course) {
    throw createError("Course not found", 404);
  }

  checkCourseAccess(course, user);

  await cloudinary.uploader.destroy(material.publicId, {
    resource_type: "raw",
  });

  await material.deleteOne();

  return {
    message: "Learning material deleted successfully",
  };
};
