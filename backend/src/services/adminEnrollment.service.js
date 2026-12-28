import mongoose from "mongoose";
import Enrollment from "../models/Enrollment.js";
import User from "../models/User.js";
import Course from "../models/Course.js";
import Module from "../models/Module.js";
import Lesson from "../models/Lesson.js";
import Progress from "../models/Progress.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getAdminEnrollments = async (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const filter = {};
  if (query.status) {
    if (!["active", "completed", "cancelled"].includes(query.status)) {
      const error = new Error("Invalid enrollment status."); error.statusCode = 400; throw error;
    }
    filter.status = query.status;
  }
  for (const [key, label] of [["courseId", "course ID"], ["instructorId", "instructor ID"]]) {
    if (query[key] && !mongoose.isValidObjectId(query[key])) {
      const error = new Error(`Invalid ${label}.`); error.statusCode = 400; throw error;
    }
  }
  if (query.courseId) filter.course = query.courseId;
  if (query.instructorId) {
    const instructorCourses = await Course.find({ instructor: query.instructorId }).distinct("_id");
    filter.course = filter.course ? (instructorCourses.some((id) => id.equals(filter.course)) ? filter.course : { $in: [] }) : { $in: instructorCourses };
  }
  const search = typeof query.search === "string" ? query.search.trim().slice(0, 100) : "";
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    const [students, courses] = await Promise.all([
      User.find({ role: "student", $or: [{ name: regex }, { email: regex }] }).distinct("_id"),
      Course.find({ title: regex }).distinct("_id"),
    ]);
    filter.$or = [{ student: { $in: students } }, { course: { $in: courses } }];
  }
  const [records, total] = await Promise.all([
    Enrollment.find(filter).sort({ enrolledAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit)
      .populate({ path: "student", select: "name email" })
      .populate({ path: "course", select: "title instructor", populate: { path: "instructor", select: "name email" } }).lean(),
    Enrollment.countDocuments(filter),
  ]);
  const courseIds = [...new Set(records.map((item) => item.course?._id?.toString()).filter(Boolean))];
  const studentIds = [...new Set(records.map((item) => item.student?._id?.toString()).filter(Boolean))];
  const modules = courseIds.length ? await Module.find({ course: { $in: courseIds }, isPublished: true }).select("_id course").lean() : [];
  const moduleIds = modules.map((item) => item._id);
  const lessons = moduleIds.length ? await Lesson.find({ module: { $in: moduleIds }, isPublished: true }).select("_id module").lean() : [];
  const courseLessons = new Map();
  const moduleCourse = new Map(modules.map((item) => [item._id.toString(), item.course.toString()]));
  for (const lesson of lessons) {
    const courseId = moduleCourse.get(lesson.module.toString());
    courseLessons.set(courseId, [...(courseLessons.get(courseId) || []), lesson._id]);
  }
  const lessonIds = lessons.map((item) => item._id);
  const progress = studentIds.length && lessonIds.length
    ? await Progress.find({ student: { $in: studentIds }, course: { $in: courseIds }, lesson: { $in: lessonIds } }).select("student course lesson isCompleted lastAccessedAt").lean()
    : [];
  const progressMap = new Map();
  for (const item of progress) {
    const key = `${item.student}:${item.course}`;
    const value = progressMap.get(key) || { completed: new Set(), lastProgressAt: null };
    if (item.isCompleted) value.completed.add(item.lesson.toString());
    if (item.lastAccessedAt && (!value.lastProgressAt || item.lastAccessedAt > value.lastProgressAt)) value.lastProgressAt = item.lastAccessedAt;
    progressMap.set(key, value);
  }
  const enrollments = records.map((record) => {
    const totalLessons = (courseLessons.get(record.course?._id?.toString()) || []).length;
    const entry = progressMap.get(`${record.student?._id}:${record.course?._id}`);
    return { ...record, progress: { completedLessons: entry?.completed.size || 0, totalLessons, percentage: totalLessons ? Math.round(((entry?.completed.size || 0) / totalLessons) * 100) : null, lastProgressAt: entry?.lastProgressAt || null } };
  });
  return { enrollments, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};
