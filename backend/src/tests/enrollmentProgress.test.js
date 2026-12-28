import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const progressFindOne = jest.fn();
const progressFind = jest.fn();
const progressCreate = jest.fn();
const progressCountDocuments = jest.fn();
const enrollmentExists = jest.fn();
const enrollmentFindOne = jest.fn();
const enrollmentUpdateOne = jest.fn();
const lessonFindById = jest.fn();
const lessonFind = jest.fn();
const moduleFindById = jest.fn();
const moduleFind = jest.fn();
const courseFindOne = jest.fn();
const awardReward = jest.fn();
const updateLearningStreak = jest.fn();
const checkAndUnlockAchievements = jest.fn();

jest.unstable_mockModule("../models/Progress.js", () => ({
  default: {
    findOne: progressFindOne,
    find: progressFind,
    create: progressCreate,
    countDocuments: progressCountDocuments,
  },
}));
jest.unstable_mockModule("../models/Enrollment.js", () => ({
  default: {
    exists: enrollmentExists,
    findOne: enrollmentFindOne,
    updateOne: enrollmentUpdateOne,
  },
}));
jest.unstable_mockModule("../models/Lesson.js", () => ({
  default: { findById: lessonFindById, find: lessonFind },
}));
jest.unstable_mockModule("../models/Module.js", () => ({
  default: { findById: moduleFindById, find: moduleFind },
}));
jest.unstable_mockModule("../models/Course.js", () => ({
  default: { findOne: courseFindOne },
}));
jest.unstable_mockModule("../models/Gamification.js", () => ({
  default: {},
}));
jest.unstable_mockModule("../services/gamification.service.js", () => ({
  awardReward,
  updateLearningStreak,
}));
jest.unstable_mockModule("../services/achievement.service.js", () => ({
  checkAndUnlockAchievements,
}));

const {
  getCourseProgress,
  markLessonCompleted,
} = await import("../services/progress.service.js");

const studentId = "507f1f77bcf86cd799439011";
const courseId = "507f1f77bcf86cd799439012";
const moduleId = "507f1f77bcf86cd799439013";
const lessonId = "507f1f77bcf86cd799439014";

describe("enrollment and lesson progress", () => {
  beforeEach(() => {
    for (const mock of [
      progressFindOne,
      progressFind,
      progressCreate,
      progressCountDocuments,
      enrollmentExists,
      enrollmentFindOne,
      enrollmentUpdateOne,
      lessonFindById,
      lessonFind,
      moduleFindById,
      moduleFind,
      courseFindOne,
      awardReward,
      updateLearningStreak,
      checkAndUnlockAchievements,
    ]) {
      mock.mockReset();
    }

    awardReward.mockResolvedValue({ rewarded: true });
    updateLearningStreak.mockResolvedValue({});
    checkAndUnlockAchievements.mockResolvedValue([]);
    enrollmentUpdateOne.mockResolvedValue({ acknowledged: true });
    enrollmentExists.mockResolvedValue({ _id: courseId });
    enrollmentFindOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({ _id: courseId }),
    });
    lessonFindById.mockResolvedValue({
      _id: lessonId,
      module: moduleId,
      title: "Published lesson",
      isPublished: true,
    });
    moduleFindById.mockResolvedValue({
      _id: moduleId,
      course: courseId,
      isPublished: true,
    });
    courseFindOne.mockResolvedValue({
      _id: courseId,
      title: "Course",
      status: "published",
    });
    moduleFind.mockReturnValue({
      select: jest.fn().mockResolvedValue([{ _id: moduleId }]),
    });
    lessonFind.mockReturnValue({
      select: jest.fn().mockResolvedValue([{ _id: lessonId }]),
    });
    progressFind.mockReturnValue({
      select: jest.fn().mockResolvedValue([]),
    });
  });

  test("requires an active or completed enrollment before recording completion", async () => {
    enrollmentExists.mockResolvedValue(null);

    await expect(
      markLessonCompleted(studentId, lessonId)
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(progressFindOne).not.toHaveBeenCalled();
    expect(awardReward).not.toHaveBeenCalled();
  });

  test("marks enrollment complete and rewards a course only after all published lessons are done", async () => {
    const progress = {
      student: studentId,
      course: courseId,
      module: moduleId,
      lesson: lessonId,
      isCompleted: false,
      completedAt: null,
      save: jest.fn().mockResolvedValue(undefined),
    };
    progressFindOne.mockResolvedValue(progress);
    progressCountDocuments.mockResolvedValue(1);

    const result = await markLessonCompleted(studentId, lessonId);

    expect(result.isCourseCompleted).toBe(true);
    expect(progress.isCompleted).toBe(true);
    expect(progress.completedAt).toEqual(expect.any(Date));
    expect(enrollmentUpdateOne).toHaveBeenCalledWith(
      { student: studentId, course: courseId, status: "active" },
      {
        $set: {
          status: "completed",
          completedAt: expect.any(Date),
        },
      }
    );
    expect(awardReward).toHaveBeenCalledWith(
      expect.objectContaining({ eventKey: `course-completed:${courseId}` })
    );
    expect(updateLearningStreak).toHaveBeenCalledWith(studentId);
    expect(checkAndUnlockAchievements).toHaveBeenCalledWith(studentId);
  });

  test("keeps enrollment active when a published lesson remains incomplete", async () => {
    const progress = {
      student: studentId,
      course: courseId,
      module: moduleId,
      lesson: lessonId,
      isCompleted: false,
      completedAt: null,
      save: jest.fn().mockResolvedValue(undefined),
    };
    progressFindOne.mockResolvedValue(progress);
    progressCountDocuments.mockResolvedValue(1);
    lessonFind.mockReturnValue({
      select: jest.fn().mockResolvedValue([
        { _id: lessonId },
        { _id: "507f1f77bcf86cd799439015" },
      ]),
    });

    const result = await markLessonCompleted(studentId, lessonId);

    expect(result.isCourseCompleted).toBe(false);
    expect(enrollmentUpdateOne).not.toHaveBeenCalledWith(
      expect.objectContaining({ status: "active" }),
      expect.objectContaining({ $set: expect.objectContaining({ status: "completed" }) })
    );
    expect(awardReward).not.toHaveBeenCalledWith(
      expect.objectContaining({ eventKey: `course-completed:${courseId}` })
    );
  });

  test("calculates zero progress from courses without published lessons", async () => {
    moduleFind.mockReturnValue({
      select: jest.fn().mockResolvedValue([]),
    });
    lessonFind.mockReturnValue({
      select: jest.fn().mockResolvedValue([]),
    });

    const result = await getCourseProgress(studentId, courseId);

    expect(result).toMatchObject({
      totalLessons: 0,
      completedLessons: 0,
      percentage: 0,
      isCompleted: false,
    });
    expect(enrollmentUpdateOne).toHaveBeenCalledWith(
      { student: studentId, course: courseId, status: "completed" },
      { $set: { status: "active", completedAt: null } }
    );
  });

  test("recalculates course status when the published curriculum expands", async () => {
    lessonFind.mockReturnValue({
      select: jest.fn().mockResolvedValue([
        { _id: lessonId },
        { _id: "507f1f77bcf86cd799439015" },
      ]),
    });
    progressFind.mockReturnValue({
      select: jest.fn().mockResolvedValue([{ lesson: lessonId }]),
    });

    const result = await getCourseProgress(studentId, courseId);

    expect(result).toMatchObject({
      totalLessons: 2,
      completedLessons: 1,
      remainingLessons: 1,
      percentage: 50,
      isCompleted: false,
    });
    expect(enrollmentUpdateOne).toHaveBeenCalledWith(
      { student: studentId, course: courseId, status: "completed" },
      { $set: { status: "active", completedAt: null } }
    );
  });
});
