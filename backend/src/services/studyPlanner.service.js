import mongoose from "mongoose";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";
import StudyPlan from "../models/StudyPlan.js";
import StudyTask from "../models/StudyTask.js";
import StudySession from "../models/StudySession.js";

const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const checkId = (value, label) => {
  if (!mongoose.isValidObjectId(value)) throw fail(`Invalid ${label}.`, 400);
};

const getOwnedPlan = async (studentId, planId) => {
  checkId(planId, "study plan ID");
  const plan = await StudyPlan.findOne({ _id: planId, student: studentId });
  if (!plan) throw fail("Study plan not found.", 404);
  return plan;
};

const getEnrolledCourse = async (studentId, courseId) => {
  if (!courseId) return null;
  checkId(courseId, "course ID");
  const enrollment = await Enrollment.findOne({ student: studentId, course: courseId, status: { $in: ["active", "completed"] } }).lean();
  if (!enrollment) throw fail("An active or completed enrollment is required for this course.", 403);
  const course = await Course.findById(courseId).select("title status").lean();
  if (!course) throw fail("Course not found.", 404);
  if (course.status !== "published") throw fail("This course is not currently available for study planning.", 403);
  return course;
};

const resolveLesson = async (studentId, lessonId, courseId) => {
  if (!lessonId) return null;
  checkId(lessonId, "lesson ID");
  const lesson = await Lesson.findOne({ _id: lessonId, isPublished: true }).select("_id module title").lean();
  if (!lesson) throw fail("Published lesson not found.", 404);
  const module = await Module.findOne({ _id: lesson.module, isPublished: true }).select("course").lean();
  if (!module) throw fail("Published lesson module not found.", 404);
  const enrollment = await Enrollment.findOne({ student: studentId, course: module.course, status: { $in: ["active", "completed"] } }).lean();
  if (!enrollment) throw fail("You are not enrolled in the lesson course.", 403);
  if (courseId && module.course.toString() !== courseId.toString()) throw fail("Lesson does not belong to the selected course.", 400);
  return { lesson, courseId: module.course };
};

export const createStudyPlan = async (studentId, input) => {
  if (input.courseId) await getEnrolledCourse(studentId, input.courseId);
  return StudyPlan.create({ ...input, student: studentId, course: input.courseId || null });
};

export const listStudyPlans = async (studentId, { page = 1, limit = 50, status } = {}) => {
  const filter = { student: studentId };
  if (status) filter.status = status;
  const [plans, total] = await Promise.all([
    StudyPlan.find(filter).populate("course", "title").sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    StudyPlan.countDocuments(filter),
  ]);
  return { plans, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getStudyPlan = async (studentId, planId) => {
  const plan = await getOwnedPlan(studentId, planId);
  const tasks = await StudyTask.find({ student: studentId, plan: plan._id }).populate("course", "title").populate("lesson", "title duration").sort({ scheduledAt: 1, _id: 1 }).lean();
  return { plan, tasks };
};

export const updateStudyPlan = async (studentId, planId, input) => {
  const plan = await getOwnedPlan(studentId, planId);
  const nextStart = input.startDate || plan.startDate;
  const nextTarget = input.targetDate || plan.targetDate;
  if (nextTarget < nextStart) throw fail("Target date must be on or after the start date.", 400);
  if (input.courseId) await getEnrolledCourse(studentId, input.courseId);
  if (input.courseId !== undefined && String(input.courseId || "") !== String(plan.course || "") && await StudyTask.exists({ student: studentId, plan: plan._id })) {
    throw fail("A plan course cannot be changed after tasks have been added.", 409);
  }
  if (input.courseId === null) input.course = null;
  else if (input.courseId) input.course = input.courseId;
  delete input.courseId;
  Object.assign(plan, input);
  return plan.save();
};

export const createStudyTask = async (studentId, planId, input) => {
  const plan = await getOwnedPlan(studentId, planId);
  if (["completed", "archived"].includes(plan.status)) throw fail("Tasks cannot be added to a completed or archived plan.", 409);
  let courseId = input.courseId ?? plan.course;
  if (courseId) await getEnrolledCourse(studentId, courseId);
  const resolved = await resolveLesson(studentId, input.lessonId, courseId);
  if (resolved) courseId = resolved.courseId;
  if (plan.course && courseId && plan.course.toString() !== courseId.toString()) throw fail("Task course must match the study plan course.", 400);
  return StudyTask.create({ ...input, student: studentId, plan: plan._id, course: courseId || null, lesson: resolved?.lesson._id || null });
};

export const listStudyTasks = async (studentId, { page = 1, limit = 50, status, from, to, planId } = {}) => {
  const filter = { student: studentId };
  if (status) filter.status = status;
  if (planId) { checkId(planId, "study plan ID"); filter.plan = planId; }
  if (from || to) filter.scheduledAt = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
  const [tasks, total] = await Promise.all([
    StudyTask.find(filter).populate("plan", "title status timeZone").populate("course", "title").populate("lesson", "title duration").sort({ scheduledAt: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    StudyTask.countDocuments(filter),
  ]);
  return { tasks, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const updateStudyTask = async (studentId, taskId, input) => {
  checkId(taskId, "study task ID");
  const task = await StudyTask.findOne({ _id: taskId, student: studentId });
  if (!task) throw fail("Study task not found.", 404);
  if (await StudySession.exists({ task: task._id, status: "in_progress" })) throw fail("A task with an active study session cannot be changed.", 409);
  const plan = await getOwnedPlan(studentId, task.plan);
  const courseId = input.courseId !== undefined ? input.courseId : task.course;
  if (courseId) await getEnrolledCourse(studentId, courseId);
  const lessonId = input.lessonId !== undefined ? input.lessonId : task.lesson;
  const resolved = await resolveLesson(studentId, lessonId, courseId);
  const nextCourse = resolved?.courseId || courseId || null;
  if (plan.course && nextCourse && plan.course.toString() !== nextCourse.toString()) throw fail("Task course must match the study plan course.", 400);
  if (input.status === "completed" && task.status !== "completed" && await StudySession.exists({ task: task._id, status: "in_progress" })) throw fail("Complete the active study session before completing this task.", 409);
  Object.assign(task, input, { course: nextCourse, lesson: resolved?.lesson._id || null });
  delete task.courseId;
  delete task.lessonId;
  return task.save();
};

export const deleteStudyTask = async (studentId, taskId) => {
  checkId(taskId, "study task ID");
  const task = await StudyTask.findOne({ _id: taskId, student: studentId });
  if (!task) throw fail("Study task not found.", 404);
  if (await StudySession.exists({ task: task._id })) throw fail("Tasks with study session history cannot be deleted. Cancel the task instead.", 409);
  await task.deleteOne();
  return task;
};

export const startStudySession = async (studentId, input) => {
  let plan = null;
  let task = null;
  let courseId = input.courseId || null;
  if (input.planId) plan = await getOwnedPlan(studentId, input.planId);
  if (input.taskId) {
    checkId(input.taskId, "study task ID");
    task = await StudyTask.findOne({ _id: input.taskId, student: studentId });
    if (!task) throw fail("Study task not found.", 404);
    if (task.status === "completed" || task.status === "cancelled") throw fail("A completed or cancelled task cannot start a session.", 409);
    if (plan && task.plan.toString() !== plan._id.toString()) throw fail("Task does not belong to the selected plan.", 400);
    plan ||= await getOwnedPlan(studentId, task.plan);
    if (courseId && task.course && courseId.toString() !== task.course.toString()) throw fail("Task does not belong to the selected course.", 400);
    courseId ||= task.course;
  }
  if (plan && ["completed", "archived"].includes(plan.status)) throw fail("A study session cannot start for a completed or archived plan.", 409);
  if (plan?.course && courseId && plan.course.toString() !== courseId.toString()) throw fail("Session course must match the study plan course.", 400);
  if (courseId) await getEnrolledCourse(studentId, courseId);
  if (!courseId && plan?.course) courseId = plan.course;
  try {
    return await StudySession.create({ student: studentId, plan: plan?._id || null, task: task?._id || null, course: courseId, startedAt: new Date() });
  } catch (error) {
    if (error.code === 11000) throw fail("You already have an active study session.", 409);
    throw error;
  }
};

export const completeStudySession = async (studentId, sessionId) => {
  checkId(sessionId, "study session ID");
  const session = await StudySession.findOne({ _id: sessionId, student: studentId, status: "in_progress" });
  if (!session) throw fail("Active study session not found.", 404);
  const endedAt = new Date();
  const durationSeconds = Math.floor((endedAt.getTime() - session.startedAt.getTime()) / 1000);
  if (durationSeconds < 0) throw fail("Study session duration is invalid.", 400);
  if (durationSeconds > 43200) {
    await StudySession.updateOne(
      { _id: session._id, student: studentId, status: "in_progress" },
      { $set: { status: "expired", endedAt, durationSeconds: 0 } }
    );
    throw fail("This study session expired after 12 hours and was not counted.", 400);
  }
  const updated = await StudySession.findOneAndUpdate(
    { _id: session._id, student: studentId, status: "in_progress" },
    { $set: { status: "completed", endedAt, durationSeconds } },
    { new: true, runValidators: true }
  );
  if (!updated) throw fail("Study session was already completed.", 409);
  return updated;
};

export const listStudySessions = async (studentId, { page = 1, limit = 50, from, to, status } = {}) => {
  const filter = { student: studentId };
  if (status) filter.status = status;
  if (from || to) filter.startedAt = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
  const [sessions, total] = await Promise.all([
    StudySession.find(filter).populate("plan", "title timeZone").populate("task", "title").populate("course", "title").sort({ startedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    StudySession.countDocuments(filter),
  ]);
  return { sessions, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

const dateKey = (date, zone) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

export const getStudyPlannerAnalytics = async (studentId) => {
  const [plans, tasks, sessions] = await Promise.all([
    StudyPlan.find({ student: studentId }).lean(),
    StudyTask.find({ student: studentId }).select("status scheduledAt").lean(),
    StudySession.find({ student: studentId, status: "completed" }).select("plan startedAt durationSeconds").lean(),
  ]);
  const now = new Date();
  const planAnalytics = plans.map((plan) => {
    const zone = plan.timeZone || "UTC";
    const today = dateKey(now, zone);
    const dayParts = today.split("-").map(Number);
    const localDate = new Date(Date.UTC(dayParts[0], dayParts[1] - 1, dayParts[2]));
    const weekStart = new Date(localDate);
    weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
    const weekStartKey = dateKey(weekStart, "UTC");
    const ownSessions = sessions.filter((session) => session.plan?.toString() === plan._id.toString());
    const todaySeconds = ownSessions.filter((session) => dateKey(session.startedAt, zone) === today).reduce((sum, session) => sum + (session.durationSeconds || 0), 0);
    const weekSeconds = ownSessions.filter((session) => dateKey(session.startedAt, zone) >= weekStartKey && dateKey(session.startedAt, zone) <= today).reduce((sum, session) => sum + (session.durationSeconds || 0), 0);
    const ownTasks = tasks.filter((task) => task.plan.toString() === plan._id.toString());
    return {
      planId: plan._id,
      todayRecordedMinutes: Math.floor(todaySeconds / 60),
      weekRecordedMinutes: Math.floor(weekSeconds / 60),
      dailyGoalMinutes: plan.dailyGoalMinutes,
      weeklyGoalMinutes: plan.weeklyGoalMinutes,
      completedTasks: ownTasks.filter((task) => task.status === "completed").length,
      pendingTasks: ownTasks.filter((task) => ["pending", "in_progress"].includes(task.status)).length,
      overdueTasks: ownTasks.filter((task) => task.status === "pending" && task.scheduledAt < now).length,
    };
  });
  const completedDurationSeconds = sessions.reduce((sum, session) => sum + (session.durationSeconds || 0), 0);
  return {
    plans: { total: plans.length, active: plans.filter((plan) => plan.status === "active").length, completed: plans.filter((plan) => plan.status === "completed").length, paused: plans.filter((plan) => plan.status === "paused").length, archived: plans.filter((plan) => plan.status === "archived").length },
    tasks: { total: tasks.length, completed: tasks.filter((task) => task.status === "completed").length, pending: tasks.filter((task) => task.status === "pending").length, inProgress: tasks.filter((task) => task.status === "in_progress").length, overdue: tasks.filter((task) => task.status === "pending" && task.scheduledAt < now).length },
    totalRecordedMinutes: Math.floor(completedDurationSeconds / 60),
    planGoals: planAnalytics,
  };
};
