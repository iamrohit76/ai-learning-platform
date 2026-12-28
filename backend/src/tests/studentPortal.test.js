import { afterEach, describe, expect, jest, test } from "@jest/globals";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Lesson from "../models/Lesson.js";
import LearningMaterial from "../models/LearningMaterial.js";
import Module from "../models/Module.js";
import Reward from "../models/Reward.js";
import { getPublishedCourseCurriculum } from "../services/course.service.js";
import { getCourseLeaderboard } from "../services/gamification.service.js";

jest.unstable_mockModule("../services/document-processing.service.js", () => ({
  extractDocumentText: jest.fn(),
}));
const { getMaterialsByCourse } = await import("../services/material.service.js");

const courseId = "507f1f77bcf86cd799439011";
const studentId = "507f1f77bcf86cd799439012";

describe("Student portal access and data", () => {
  afterEach(() => jest.restoreAllMocks());

  test("published course curriculum contains only published modules and lesson fields", async () => {
    const moduleId = "507f1f77bcf86cd799439013";
    const courseQuery = {
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({ _id: courseId, title: "Course" }),
      }),
    };
    const moduleQuery = {
      select: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([{ _id: moduleId, title: "Module", order: 1 }]),
      }),
    };
    const lessonQuery = {
      select: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([{ _id: "507f1f77bcf86cd799439014", module: moduleId, title: "Lesson", order: 1 }]),
      }),
    };
    const courseFind = jest.spyOn(Course, "findOne").mockReturnValue(courseQuery);
    const moduleFind = jest.spyOn(Module, "find").mockReturnValue(moduleQuery);
    const lessonFind = jest.spyOn(Lesson, "find").mockReturnValue(lessonQuery);

    const result = await getPublishedCourseCurriculum(courseId);

    expect(courseFind).toHaveBeenCalledWith({ _id: courseId, status: "published" });
    expect(moduleFind).toHaveBeenCalledWith({ course: courseId, isPublished: true });
    expect(lessonFind).toHaveBeenCalledWith({
      module: { $in: [moduleId] },
      isPublished: true,
    });
    expect(result.modules[0].lessons[0].title).toBe("Lesson");
  });

  test("students without enrollment cannot retrieve course materials", async () => {
    jest.spyOn(Course, "findById").mockResolvedValue({
      _id: courseId,
      status: "published",
      instructor: "507f1f77bcf86cd799439015",
    });
    const enrollmentCheck = jest.spyOn(Enrollment, "exists").mockResolvedValue(null);
    const materialQuery = jest.spyOn(LearningMaterial, "find");

    await expect(
      getMaterialsByCourse(courseId, { id: studentId, role: "student" })
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(enrollmentCheck).toHaveBeenCalledWith({
      student: studentId,
      course: courseId,
      status: { $in: ["active", "completed"] },
    });
    expect(materialQuery).not.toHaveBeenCalled();
  });

  test("course leaderboard rejects students who are not enrolled", async () => {
    jest.spyOn(Course, "findOne").mockReturnValue({
      select: jest.fn().mockResolvedValue({ _id: courseId }),
    });
    jest.spyOn(Enrollment, "exists").mockResolvedValue(null);
    const aggregate = jest.spyOn(Reward, "aggregate");

    await expect(
      getCourseLeaderboard({ courseId, studentId, page: 1, limit: 10 })
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(aggregate).not.toHaveBeenCalled();
  });
});
