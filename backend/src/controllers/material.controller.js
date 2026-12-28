
import {
  createMaterial,
  updateMaterial,
  getMaterialsByCourse,
  deleteMaterial,
} from "../services/material.service.js";

import {
  createMaterialSchema,
  updateMaterialSchema,
} from "../validators/material.validator.js";

// Create Learning Material
export const createMaterialController = async (req, res, next) => {
  try {
    const validation = createMaterialSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const material = await createMaterial(
      validation.data,
      req.file,
      req.user
    );

    return res.status(201).json({
      success: true,
      message: "Learning material uploaded successfully",
      data: material,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMaterialController = async (req, res, next) => {
  try {
    const validation = updateMaterialSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const material = await updateMaterial(
      req.params.id,
      validation.data,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Learning material updated successfully",
      data: material,
    });
  } catch (error) {
    next(error);
  }
};

// Get Materials by Course
export const getMaterialsByCourseController = async (
  req,
  res,
  next
) => {
  try {
    const materials = await getMaterialsByCourse(
      req.params.courseId,
      req.user
    );

    return res.status(200).json({
      success: true,
      count: materials.length,
      data: materials,
    });
  } catch (error) {
    next(error);
  }
};

// Delete Learning Material
export const deleteMaterialController = async (req, res, next) => {
  try {
    const result = await deleteMaterial(
      req.params.id,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
