
import Progress from "../models/Progress.js";
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";
import Course from "../models/Course.js";

// MARK LESSON AS COMPLETED
export const markLessonCompleted = async (studentId, lessonId) => {
  const lesson = await Lesson.findById(lessonId);

  if (!lesson || !lesson.isPublished) {
    throw new Error("Published lesson not found.");
  }

  const module = await Module.findById(lesson.module);

  if (!module || !module.isPublished) {
    throw new Error("Published module not found.");
  }

  const course = await Course.findById(module.course);

  if (!course || course.status !== "published") {
    throw new Error("Published course not found.");
  }

  const progress = await Progress.findOneAndUpdate(
    {
      student: studentId,
      lesson: lessonId,
    },
    {
      $set: {
        course: course._id,
        module: module._id,
        isCompleted: true,
        completedAt: new Date(),
        lastAccessedAt: new Date(),
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return progress;
};

// GET STUDENT COURSE PROGRESS
export const getCourseProgress = async (studentId, courseId) => {
  const course = await Course.findOne({
    _id: courseId,
    status: "published",
  });

  if (!course) {
    throw new Error("Published course not found.");
  }

  const modules = await Module.find({
    course: courseId,
    isPublished: true,
  }).select("_id");

  const moduleIds = modules.map((module) => module._id);

  const lessons = await Lesson.find({
    module: { $in: moduleIds },
    isPublished: true,
  }).select("_id module title order");

  const totalLessons = lessons.length;

  const completedProgress = await Progress.find({
    student: studentId,
    course: courseId,
    isCompleted: true,
  }).select("lesson");

  const completedLessonIds = new Set(
    completedProgress.map((item) => item.lesson.toString())
  );

  const completedLessons = lessons.filter((lesson) =>
    completedLessonIds.has(lesson._id.toString())
  ).length;

  const percentage =
    totalLessons === 0
      ? 0
      : Math.round((completedLessons / totalLessons) * 100);

  return {
    courseId,
    totalLessons,
    completedLessons,
    remainingLessons: totalLessons - completedLessons,
    percentage,
    isCompleted: totalLessons > 0 && completedLessons === totalLessons,
  };
};

// GET ALL LESSON PROGRESS FOR A COURSE
export const getStudentLessonProgress = async (studentId, courseId) => {
  return Progress.find({
    student: studentId,
    course: courseId,
  })
    .populate("lesson", "title duration order")
    .populate("module", "title order")
    .sort({ createdAt: -1 });
};
