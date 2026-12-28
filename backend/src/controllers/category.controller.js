import {
  listCategories,
  syncCategoriesFromCourses,
  getCategoryWithCourses,
  createCategory,
  updateCategory,
  uploadCategoryImage,
  deleteCategory,
} from "../services/category.service.js";
import {
  createCategorySchema,
  updateCategorySchema,
  categoryListSchema,
} from "../validators/category.validator.js";

export const listCategoriesController = async (req, res, next) => {
  try {
    const validation = categoryListSchema.safeParse(req.query);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid category filters.",
        errors: validation.error.issues,
      });
    }

    const result = await listCategories(validation.data);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const syncCategoriesController = async (req, res, next) => {
  try {
    const result = await syncCategoriesFromCourses(req.user.id);
    return res.status(200).json({
      success: true,
      message: `${result.createdCount} category(ies) synced from existing courses.`,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getCategoryByIdController = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const result = await getCategoryWithCourses(req.params.id, { page, limit });
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const createCategoryController = async (req, res, next) => {
  try {
    const validation = createCategorySchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const category = await createCategory(validation.data, req.user.id);
    return res.status(201).json({
      success: true,
      message: "Category created successfully.",
      data: { category },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateCategoryController = async (req, res, next) => {
  try {
    const validation = updateCategorySchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const category = await updateCategory(req.params.id, validation.data);
    return res.status(200).json({
      success: true,
      message: "Category updated successfully.",
      data: { category },
    });
  } catch (error) {
    return next(error);
  }
};

export const uploadCategoryImageController = async (req, res, next) => {
  try {
    const category = await uploadCategoryImage(req.params.id, req.file);
    return res.status(200).json({
      success: true,
      message: "Category image updated successfully.",
      data: { category },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteCategoryController = async (req, res, next) => {
  try {
    const reassignTo = typeof req.body?.reassignTo === "string"
      ? req.body.reassignTo
      : typeof req.query.reassignTo === "string"
      ? req.query.reassignTo
      : undefined;

    const result = await deleteCategory(req.params.id, { reassignTo });
    return res.status(200).json({
      success: true,
      message: result.reassignedCourses > 0
        ? `Category deleted and ${result.reassignedCourses} course(s) reassigned.`
        : "Category deleted successfully.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
