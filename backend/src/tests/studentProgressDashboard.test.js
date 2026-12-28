import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import mongoose from "mongoose";

const enrollmentFind = jest.fn();
const enrollmentBulkWrite = jest.fn();
const progressAggregate = jest.fn();
const progressFind = jest.fn();
const moduleFind = jest.fn();
const lessonFind = jest.fn();
const gamificationFindOne = jest.fn();

jest.unstable_mockModule("../models/Enrollment.js", () => ({
  default: { find: enrollmentFind, bulkWrite: enrollmentBulkWrite },
}));
jest.unstable_mockModule("../models/Progress.js", () => ({
  default: { aggregate: progressAggregate, find: progressFind },
}));
jest.unstable_mockModule("../models/Module.js", () => ({
  default: { find: moduleFind },
}));
jest.unstable_mockModule("../models/Lesson.js", () => ({
  default: { find: lessonFind },
}));
jest.unstable_mockModule("../models/Course.js", () => ({
  default: {},
}));
jest.unstable_mockModule("../models/Gamification.js", () => ({
  default: { findOne: gamificationFindOne },
}));
jest.unstable_mockModule("../services/gamification.service.js", () => ({
  awardReward: jest.fn(),
  updateLearningStreak: jest.fn(),
}));
jest.unstable_mockModule("../services/achievement.service.js", () => ({
  checkAndUnlockAchievements: jest.fn(),
}));

const { getStudentProgressDashboard } = await import(
  "../services/progress.service.js"
);

const studentId = "507f1f77bcf86cd799439011";
const courseId = "507f1f77bcf86cd799439012";
const enrollmentId = "507f1f77bcf86cd799439013";
const moduleId = "507f1f77bcf86cd799439014";
const lessonId = "507f1f77bcf86cd799439015";
const progressId = "507f1f77bcf86cd799439016";

const query = (result) => {
  const chain = {
    populate: jest.fn(),
    sort: jest.fn(),
    select: jest.fn(),
    limit: jest.fn(),
    lean: jest.fn().mockResolvedValue(result),
  };
  for (const method of ["populate", "sort", "select", "limit"]) {
    chain[method].mockReturnValue(chain);
  }
  return chain;
};

describe("student progress dashboard aggregation", () => {
  beforeEach(() => {
    for (const mock of [
      enrollmentFind,
      enrollmentBulkWrite,
      progressAggregate,
      progressFind,
      moduleFind,
      lessonFind,
      gamificationFindOne,
    ]) {
      mock.mockReset();
    }

    const courseObjectId = new mongoose.Types.ObjectId(courseId);
    const moduleObjectId = new mongoose.Types.ObjectId(moduleId);
    const lessonObjectId = new mongoose.Types.ObjectId(lessonId);
    const progressObjectId = new mongoose.Types.ObjectId(progressId);
    const enrollment = {
      _id: enrollmentId,
      student: studentId,
      course: {
        _id: courseObjectId,
        title: "Database Systems",
        status: "published",
      },
      status: "active",
      enrolledAt: new Date("2025-01-01T00:00:00.000Z"),
      completedAt: null,
    };
    enrollmentFind.mockReturnValue(query([enrollment]));
    moduleFind.mockReturnValue(
      query([{ _id: moduleObjectId, course: courseObjectId }])
    );
    lessonFind.mockReturnValue(
      query([{ _id: lessonObjectId, module: moduleObjectId }])
    );
    const completedAt = new Date("2025-02-01T00:00:00.000Z");
    const latestRow = {
      _id: courseObjectId,
      completedIds: [lessonObjectId],
      completedLessons: 1,
      lastAccessedAt: completedAt,
      lastProgressId: progressObjectId,
    };
    progressAggregate
      .mockResolvedValueOnce([latestRow])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    gamificationFindOne.mockReturnValue(
      query({ currentStreak: 3 })
    );
    const populatedProgress = {
      _id: progressObjectId,
      course: courseObjectId,
      module: { _id: moduleObjectId, title: "Foundations", order: 1 },
      lesson: { _id: lessonObjectId, title: "Relational models", duration: 12, order: 1 },
      isCompleted: true,
      completedAt,
      lastAccessedAt: completedAt,
    };
    progressFind
      .mockReturnValueOnce(query([populatedProgress]))
      .mockReturnValueOnce(query([{ ...populatedProgress, course: { _id: courseObjectId, title: "Database Systems" } }]));
    enrollmentBulkWrite.mockResolvedValue({ acknowledged: true });
  });

  test("uses published lesson data and reconciles enrollment completion", async () => {
    const dashboard = await getStudentProgressDashboard(studentId);

    expect(moduleFind).toHaveBeenCalledWith({
      course: { $in: [expect.anything()] },
      isPublished: true,
    });
    expect(lessonFind).toHaveBeenCalledWith({
      module: { $in: [expect.anything()] },
      isPublished: true,
    });
    expect(dashboard.summary).toMatchObject({
      enrolledCourses: 1,
      completedCourses: 1,
      inProgressCourses: 0,
      completedLessons: 1,
      totalLessons: 1,
      overallProgress: 100,
      currentStreak: 3,
    });
    expect(dashboard.courses[0].enrollment.status).toBe("completed");
    expect(dashboard.courses[0].progress.isCompleted).toBe(true);
    expect(dashboard.courses[0].progress).toMatchObject({ totalModules: 1, completedModules: 1 });
    expect(enrollmentBulkWrite).toHaveBeenCalledWith(
      [
        {
          updateOne: {
            filter: { _id: enrollmentId, status: "active" },
            update: {
              $set: {
                status: "completed",
                completedAt: expect.any(Date),
              },
            },
          },
        },
      ],
      { ordered: false }
    );
  });
});
