import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import User from "../models/User.js";

export async function listPublishedCourses({ page, limit, search, category }) {
  const filter = { status: "published" };
  if (category) filter.category = category;
  if (search) filter.title = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const [data, total] = await Promise.all([
    Course.find(filter)
      .select("title description shortDescription thumbnail category difficulty duration instructor")
      .populate("instructor", "name -_id")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit).limit(limit).lean(),
    Course.countDocuments(filter),
  ]);
  return { data, pagination: { page, total, limit, totalPages: Math.ceil(total / limit) } };
}

export async function getPublicOverview() {
  const published = { status: "published" };
  const [categories, courses, students, instructors, completions] = await Promise.all([
    Course.distinct("category", published),
    Course.countDocuments(published),
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "instructor" }),
    Enrollment.countDocuments({ status: "completed" }),
  ]);
  return { categories: categories.filter(Boolean).sort(), courses, students, instructors, completions };
}
