
import {
  createModule,
  getModulesByCourse,
  getModuleById,
  updateModule,
  deleteModule,
} from "../services/module.service.js";

import {
  createModuleSchema,
  updateModuleSchema,
} from "../validators/module.validator.js";

// Create Module
export const createModuleController = async (req, res, next) => {
  try {
    const validation = createModuleSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const module = await createModule(
      req.params.courseId,
      validation.data,
      req.user
    );

    return res.status(201).json({
      success: true,
      message: "Module created successfully",
      data: module,
    });
  } catch (error) {
    next(error);
  }
};

// Get All Modules of a Course
export const getModulesByCourseController = async (
  req,
  res,
  next
) => {
  try {
    const modules = await getModulesByCourse(
      req.params.courseId,
      req.user
    );

    return res.status(200).json({
      success: true,
      count: modules.length,
      data: modules,
    });
  } catch (error) {
    next(error);
  }
};

// Get Module By ID
export const getModuleByIdController = async (req, res, next) => {
  try {
    const module = await getModuleById(
      req.params.id,
      req.user
    );

    return res.status(200).json({
      success: true,
      data: module,
    });
  } catch (error) {
    next(error);
  }
};

// Update Module
export const updateModuleController = async (req, res, next) => {
  try {
    const validation = updateModuleSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const module = await updateModule(
      req.params.id,
      validation.data,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Module updated successfully",
      data: module,
    });
  } catch (error) {
    next(error);
  }
};

// Delete Module
export const deleteModuleController = async (req, res, next) => {
  try {
    const result = await deleteModule(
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
