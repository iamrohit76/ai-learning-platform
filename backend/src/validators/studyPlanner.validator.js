import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID.");
const dateTime = z.string().datetime({ offset: true }).transform((value) => new Date(value));
const timeZone = z.string().trim().min(1).max(100).refine((value) => {
  try { Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; }
}, "Use a valid IANA time zone.");

export const createStudyPlanSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).default(""),
  courseId: objectId.nullable().optional(),
  startDate: dateTime,
  targetDate: dateTime,
  dailyGoalMinutes: z.number().int().min(1).max(1440),
  weeklyGoalMinutes: z.number().int().min(1).max(10080),
  timeZone: timeZone.default("UTC"),
}).strict().refine((value) => value.targetDate >= value.startDate, {
  path: ["targetDate"], message: "Target date must be on or after the start date.",
});

export const updateStudyPlanSchema = z.object({
  title: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(2000).optional(),
  courseId: objectId.nullable().optional(),
  startDate: dateTime.optional(),
  targetDate: dateTime.optional(),
  dailyGoalMinutes: z.number().int().min(1).max(1440).optional(),
  weeklyGoalMinutes: z.number().int().min(1).max(10080).optional(),
  timeZone: timeZone.optional(),
  status: z.enum(["active", "completed", "paused", "archived"]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required.");

export const createStudyTaskSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).default(""),
  courseId: objectId.nullable().optional(),
  lessonId: objectId.nullable().optional(),
  scheduledAt: dateTime,
  estimatedDurationMinutes: z.number().int().min(1).max(1440),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
}).strict();

export const updateStudyTaskSchema = z.object({
  title: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(2000).optional(),
  courseId: objectId.nullable().optional(),
  lessonId: objectId.nullable().optional(),
  scheduledAt: dateTime.optional(),
  estimatedDurationMinutes: z.number().int().min(1).max(1440).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum(["pending", "in_progress", "completed", "cancelled"]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required.");

export const startStudySessionSchema = z.object({
  planId: objectId.nullable().optional(),
  taskId: objectId.nullable().optional(),
  courseId: objectId.nullable().optional(),
}).strict();

export const listStudyDataSchema = z.object({
  from: dateTime.optional(),
  to: dateTime.optional(),
  status: z.enum(["pending", "in_progress", "completed", "cancelled"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).strict().refine((value) => !value.from || !value.to || value.from <= value.to, {
  path: ["to"], message: "End date must be on or after start date.",
});

export const listStudyPlansSchema = z.object({
  status: z.enum(["active", "completed", "paused", "archived"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).strict();

export const listStudyTasksSchema = listStudyDataSchema.extend({ planId: objectId.optional() });

export const listStudySessionsSchema = z.object({
  from: dateTime.optional(),
  to: dateTime.optional(),
  status: z.enum(["in_progress", "completed", "expired"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).strict().refine((value) => !value.from || !value.to || value.from <= value.to, {
  path: ["to"], message: "End date must be on or after start date.",
});
