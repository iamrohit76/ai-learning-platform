import {
  completeStudySession,
  createStudyPlan,
  createStudyTask,
  deleteStudyTask,
  getStudyPlan,
  getStudyPlannerAnalytics,
  listStudyPlans,
  listStudySessions,
  listStudyTasks,
  startStudySession,
  updateStudyPlan,
  updateStudyTask,
} from "../services/studyPlanner.service.js";
import {
  createStudyPlanSchema,
  createStudyTaskSchema,
  listStudyDataSchema,
  listStudyPlansSchema,
  listStudySessionsSchema,
  listStudyTasksSchema,
  startStudySessionSchema,
  updateStudyPlanSchema,
  updateStudyTaskSchema,
} from "../validators/studyPlanner.validator.js";

const parse = (schema, input, res) => {
  const result = schema.safeParse(input);
  if (!result.success) {
    res.status(400).json({ success: false, message: "Validation failed.", errors: result.error.issues });
    return null;
  }
  return result.data;
};

export const createStudyPlanController = async (req, res, next) => {
  try {
    const input = parse(createStudyPlanSchema, req.body, res);
    if (!input) return;
    const plan = await createStudyPlan(req.user.id, input);
    return res.status(201).json({ success: true, message: "Study plan created.", data: { plan } });
  } catch (error) { return next(error); }
};

export const listStudyPlansController = async (req, res, next) => {
  try {
    const input = parse(listStudyPlansSchema, req.query, res);
    if (!input) return;
    const result = await listStudyPlans(req.user.id, input);
    return res.status(200).json({ success: true, data: result });
  } catch (error) { return next(error); }
};

export const getStudyPlanController = async (req, res, next) => {
  try {
    const data = await getStudyPlan(req.user.id, req.params.planId);
    return res.status(200).json({ success: true, data });
  } catch (error) { return next(error); }
};

export const updateStudyPlanController = async (req, res, next) => {
  try {
    const input = parse(updateStudyPlanSchema, req.body, res);
    if (!input) return;
    const plan = await updateStudyPlan(req.user.id, req.params.planId, input);
    return res.status(200).json({ success: true, message: "Study plan updated.", data: { plan } });
  } catch (error) { return next(error); }
};

export const createStudyTaskController = async (req, res, next) => {
  try {
    const input = parse(createStudyTaskSchema, req.body, res);
    if (!input) return;
    const task = await createStudyTask(req.user.id, req.params.planId, input);
    return res.status(201).json({ success: true, message: "Study task created.", data: { task } });
  } catch (error) { return next(error); }
};

export const listStudyTasksController = async (req, res, next) => {
  try {
    const input = parse(listStudyTasksSchema, req.query, res);
    if (!input) return;
    const result = await listStudyTasks(req.user.id, input);
    return res.status(200).json({ success: true, data: result });
  } catch (error) { return next(error); }
};

export const updateStudyTaskController = async (req, res, next) => {
  try {
    const input = parse(updateStudyTaskSchema, req.body, res);
    if (!input) return;
    const task = await updateStudyTask(req.user.id, req.params.taskId, input);
    return res.status(200).json({ success: true, message: "Study task updated.", data: { task } });
  } catch (error) { return next(error); }
};

export const deleteStudyTaskController = async (req, res, next) => {
  try {
    await deleteStudyTask(req.user.id, req.params.taskId);
    return res.status(200).json({ success: true, message: "Study task deleted." });
  } catch (error) { return next(error); }
};

export const startStudySessionController = async (req, res, next) => {
  try {
    const input = parse(startStudySessionSchema, req.body, res);
    if (!input) return;
    const session = await startStudySession(req.user.id, input);
    return res.status(201).json({ success: true, message: "Study session started.", data: { session } });
  } catch (error) { return next(error); }
};

export const completeStudySessionController = async (req, res, next) => {
  try {
    const session = await completeStudySession(req.user.id, req.params.sessionId);
    return res.status(200).json({ success: true, message: "Study session completed.", data: { session } });
  } catch (error) { return next(error); }
};

export const listStudySessionsController = async (req, res, next) => {
  try {
    const input = parse(listStudySessionsSchema, req.query, res);
    if (!input) return;
    const result = await listStudySessions(req.user.id, input);
    return res.status(200).json({ success: true, data: result });
  } catch (error) { return next(error); }
};

export const studyPlannerAnalyticsController = async (req, res, next) => {
  try {
    const analytics = await getStudyPlannerAnalytics(req.user.id);
    return res.status(200).json({ success: true, data: analytics });
  } catch (error) { return next(error); }
};
