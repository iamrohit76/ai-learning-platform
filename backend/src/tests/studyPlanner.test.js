import StudyPlan from "../models/StudyPlan.js";
import StudySession from "../models/StudySession.js";
import { getStudyPlan } from "../services/studyPlanner.service.js";
import { createStudyPlanSchema, createStudyTaskSchema, startStudySessionSchema } from "../validators/studyPlanner.validator.js";

describe("Study planner validation", () => {
  test("requires a valid plan date range and positive bounded goals", () => {
    const base = {
      title: "Weekly revision",
      startDate: "2026-12-21T00:00:00.000Z",
      targetDate: "2026-12-28T00:00:00.000Z",
      dailyGoalMinutes: 60,
      weeklyGoalMinutes: 300,
      timeZone: "Asia/Kolkata",
    };
    expect(createStudyPlanSchema.safeParse(base).success).toBe(true);
    expect(createStudyPlanSchema.safeParse({ ...base, targetDate: "2026-12-20T00:00:00.000Z" }).success).toBe(false);
    expect(createStudyPlanSchema.safeParse({ ...base, dailyGoalMinutes: 0 }).success).toBe(false);
  });

  test("rejects task payloads outside supported fields and bounds", () => {
    const task = { title: "Review module", scheduledAt: "2026-12-22T10:00:00.000Z", estimatedDurationMinutes: 30, priority: "high" };
    expect(createStudyTaskSchema.safeParse({ ...task, studentId: "attacker-controlled" }).success).toBe(false);
    expect(createStudyTaskSchema.safeParse(task).success).toBe(true);
  });

  test("session start accepts only optional resource references", () => {
    expect(startStudySessionSchema.safeParse({ taskId: "507f1f77bcf86cd799439011" }).success).toBe(true);
    expect(startStudySessionSchema.safeParse({ durationSeconds: 400 }).success).toBe(false);
    expect(startStudySessionSchema.safeParse({ studentId: "507f1f77bcf86cd799439011" }).success).toBe(false);
  });
});

describe("Study session model validation", () => {
  test("requires server completion timestamps and duration for completed sessions", async () => {
    const session = new StudySession({ student: "507f1f77bcf86cd799439011", status: "completed" });
    await expect(session.validate()).rejects.toThrow();
  });

  test("rejects durations beyond the server limit", async () => {
    const session = new StudySession({
      student: "507f1f77bcf86cd799439011",
      status: "completed",
      startedAt: new Date("2026-12-21T10:00:00Z"),
      endedAt: new Date("2026-12-21T23:00:00Z"),
      durationSeconds: 46800,
    });
    await expect(session.validate()).rejects.toThrow();
  });
});

describe("Study plan ownership", () => {
  afterEach(() => jest.restoreAllMocks());

  test("looks up plan details with both the plan and authenticated student ID", async () => {
    const findOne = jest.spyOn(StudyPlan, "findOne").mockResolvedValue(null);
    await expect(getStudyPlan("507f1f77bcf86cd799439011", "507f1f77bcf86cd799439012")).rejects.toMatchObject({ statusCode: 404 });
    expect(findOne).toHaveBeenCalledWith({ _id: "507f1f77bcf86cd799439012", student: "507f1f77bcf86cd799439011" });
  });
});
import { afterEach, describe, expect, jest, test } from "@jest/globals";
