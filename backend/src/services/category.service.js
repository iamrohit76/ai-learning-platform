import mongoose from "mongoose";
import Category from "../models/Category.js";
import Course from "../models/Course.js";
import {
  deleteCloudinaryImage,
  uploadImageBufferToCloudinary,
} from "./cloudinaryImage.service.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const slugify = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const listCategories = async ({
  page = 1,
  limit = 20,
  search = "",
  isActive,
} = {}) => {
  const filter = {};
  if (typeof isActive === "boolean") {
    filter.isActive = isActive;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const skip = (page - 1) * limit;

  const [categories, total, courseCountsRaw] = await Promise.all([
    Category.find(filter)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Category.countDocuments(filter),
    Course.aggregate([
      {
        $group: {
          _id: { $toLower: { $trim: { input: "$category" } } },
          totalCourses: { $sum: 1 },
          publishedCourses: {
            $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
          },
          originalName: { $first: "$category" },
        },
      },
    ]),
  ]);

  const countMap = new Map(
    courseCountsRaw.map((row) => [row._id, row])
  );

  const enriched = categories.map((category) => {
    const stats = countMap.get(category.name.toLowerCase().trim());
    return {
      ...category,
      courseCount: stats?.totalCourses ?? 0,
      publishedCourseCount: stats?.publishedCourses ?? 0,
    };
  });

  // Also return uncategorized string values present on existing courses so admin can import/sync
  const existingNames = new Set(
    (await Category.find().select("name").lean()).map((c) =>
      c.name.toLowerCase().trim()
    )
  );
  const uncatalogedCourseCategories = courseCountsRaw
    .filter((row) => row._id && !existingNames.has(row._id))
    .map((row) => ({
      name: row.originalName,
      courseCount: row.totalCourses,
    }));

  return {
    categories: enriched,
    uncatalogedCourseCategories,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const syncCategoriesFromCourses = async (adminId) => {
  const courseCategories = await Course.distinct("category");
  const created = [];

  for (const rawName of courseCategories) {
    const name = String(rawName || "").trim();
    if (name.length < 2) continue;

    const existing = await Category.findOne({
      name: new RegExp(`^${escapeRegex(name)}$`, "i"),
    }).lean();

    if (!existing) {
      const slug = slugify(name);
      const slugExists = await Category.findOne({ slug }).lean();
      if (slugExists) continue;
      const doc = await Category.create({
        name,
        slug,
        description: `Auto-imported category for ${name} courses.`,
        isActive: true,
        createdBy: adminId,
      });
      created.push(doc);
    }
  }

  return { createdCount: created.length, created };
};

export const getCategoryWithCourses = async (categoryId, { page = 1, limit = 12 } = {}) => {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw createError("Invalid category ID.", 400);
  }

  const category = await Category.findById(categoryId).lean();
  if (!category) {
    throw createError("Category not found.", 404);
  }

  const courseFilter = {
    category: new RegExp(`^${escapeRegex(category.name.trim())}$`, "i"),
  };
  const skip = (page - 1) * limit;

  const [courses, total] = await Promise.all([
    Course.find(courseFilter)
      .populate("instructor", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Course.countDocuments(courseFilter),
  ]);

  return {
    category: { ...category, courseCount: total },
    courses,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const createCategory = async (data, adminId) => {
  const nameRegex = new RegExp(`^${escapeRegex(data.name.trim())}$`, "i");
  const existing = await Category.findOne({ name: nameRegex }).lean();
  if (existing) {
    throw createError("A category with this name already exists.", 409);
  }

  const slug = slugify(data.name);
  if (!slug) {
    throw createError("Category name must contain letters or numbers.", 400);
  }

  const slugExists = await Category.findOne({ slug }).lean();
  if (slugExists) {
    throw createError("A category with a similar slug already exists.", 409);
  }

  return Category.create({
    name: data.name.trim(),
    slug,
    description: data.description ?? "",
    image: data.image ?? "",
    isActive: data.isActive ?? true,
    createdBy: adminId,
  });
};

export const updateCategory = async (categoryId, data) => {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw createError("Invalid category ID.", 400);
  }

  const category = await Category.findById(categoryId);
  if (!category) {
    throw createError("Category not found.", 404);
  }

  const oldName = category.name;

  if (data.name !== undefined && data.name.trim().toLowerCase() !== oldName.toLowerCase()) {
    const duplicate = await Category.findOne({
      _id: { $ne: category._id },
      name: new RegExp(`^${escapeRegex(data.name.trim())}$`, "i"),
    }).lean();
    if (duplicate) {
      throw createError("Another category with this name already exists.", 409);
    }

    const newSlug = slugify(data.name);
    if (!newSlug) {
      throw createError("Category name must contain letters or numbers.", 400);
    }
    const slugConflict = await Category.findOne({
      _id: { $ne: category._id },
      slug: newSlug,
    }).lean();
    if (slugConflict) {
      throw createError("Another category uses a conflicting URL slug.", 409);
    }

    category.name = data.name.trim();
    category.slug = newSlug;
  }

  if (data.description !== undefined) category.description = data.description;
  if (data.image !== undefined) category.image = data.image;
  if (data.isActive !== undefined) category.isActive = data.isActive;

  await category.save();

  // Keep string references on Course documents consistent when renaming
  if (category.name !== oldName) {
    await Course.updateMany(
      { category: new RegExp(`^${escapeRegex(oldName.trim())}$`, "i") },
      { $set: { category: category.name } }
    );
  }

  return category;
};

export const uploadCategoryImage = async (categoryId, file) => {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw createError("Invalid category ID.", 400);
  }

  const category = await Category.findById(categoryId).select("+imagePublicId");
  if (!category) {
    throw createError("Category not found.", 404);
  }

  const uploaded = await uploadImageBufferToCloudinary(
    file,
    "ai-learning-platform/categories"
  );

  const oldPublicId = category.imagePublicId;
  category.image = uploaded.secure_url;
  category.imagePublicId = uploaded.public_id;
  await category.save();

  if (oldPublicId && oldPublicId !== uploaded.public_id) {
    await deleteCloudinaryImage(oldPublicId);
  }

  return Category.findById(category._id).lean();
};

export const deleteCategory = async (categoryId, { reassignTo } = {}) => {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw createError("Invalid category ID.", 400);
  }

  const category = await Category.findById(categoryId).select("+imagePublicId");
  if (!category) {
    throw createError("Category not found.", 404);
  }

  const courseFilter = {
    category: new RegExp(`^${escapeRegex(category.name.trim())}$`, "i"),
  };
  const referencingCount = await Course.countDocuments(courseFilter);

  if (referencingCount > 0) {
    if (!reassignTo) {
      throw createError(
        `Cannot delete "${category.name}" because ${referencingCount} course(s) reference it. Please reassign those courses to another category first.`,
        409
      );
    }

    if (!mongoose.isValidObjectId(reassignTo) || reassignTo === categoryId) {
      throw createError("Please select a valid target category for reassignment.", 400);
    }

    const targetCategory = await Category.findById(reassignTo).lean();
    if (!targetCategory) {
      throw createError("Target category for reassignment not found.", 404);
    }

    await Course.updateMany(courseFilter, {
      $set: { category: targetCategory.name },
    });
  }

  const oldPublicId = category.imagePublicId;
  await category.deleteOne();

  if (oldPublicId) {
    await deleteCloudinaryImage(oldPublicId);
  }

  return {
    deletedId: categoryId,
    reassignedCourses: referencingCount,
  };
};
