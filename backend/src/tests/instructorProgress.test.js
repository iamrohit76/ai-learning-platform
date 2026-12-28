import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const courseFindOne = jest.fn();
const enrollmentFindOne = jest.fn();
const moduleFind = jest.fn();
const lessonFind = jest.fn();
const progressFind = jest.fn();

jest.unstable_mockModule("../models/Course.js", () => ({
  default: { findOne: courseFindOne },
}));
jest.unstable_mockModule("../models/Enrollment.js", () => ({
  default: { findOne: enrollmentFindOne },
}));
jest.unstable_mockModule("../models/Module.js", () => ({
  default: { find: moduleFind },
}));
jest.unstable_mockModule("../models/Lesson.js", () => ({
  default: { find: lessonFind },
}));
jest.unstable_mockModule("../models/Progress.js", () => ({
  default: { find: progressFind },
}));

const { getInstructorStudentProgress } = await import(
  "../services/instructorAnalytics.service.js"
);

const courseId = "507f1f77bcf86cd799439011";
const instructorId = "507f1f77bcf86cd799439012";
const studentId = "507f1f77bcf86cd799439013";

const query = (result) => {
  const chain = {
    select: jest.fn(),
    populate: jest.fn(),
    sort: jest.fn(),
    lean: jest.fn().mockResolvedValue(result),
  };
  for (const method of ["select", "populate", "sort"]) {
    chain[method].mockReturnValue(chain);
  }
  return chain;
};

describe("instructor student progress access", () => {
  beforeEach(() => {
    for (const mock of [
      courseFindOne,
      enrollmentFindOne,
      moduleFind,
      lessonFind,
      progressFind,
    ]) {
      mock.mockReset();
    }
  });

  test("does not return student progress unless the instructor owns the course", async () => {
    const courseQuery = query(null);
    courseFindOne.mockReturnValue(courseQuery);

    await expect(
      getInstructorStudentProgress({
        courseId,
        instructorId,
        studentId,
      })
    ).rejects.toMatchObject({ statusCode: 404 });

    expect(courseFindOne).toHaveBeenCalledWith({
      _id: courseId,
      instructor: instructorId,
    });
    expect(courseQuery.select).toHaveBeenCalledWith("title status instructor");
  });

  test("returns per-lesson completion only for an enrolled student", async () => {
    const completedAt = new Date("2025-02-01T00:00:00.000Z");
    courseFindOne.mockReturnValue(
      query({ _id: courseId, title: "Course", instructor: instructorId })
    );
    enrollmentFindOne.mockReturnValue(
      query({
        student: { _id: studentId, name: "Student", email: "student@example.test" },
        status: "active",
        enrolledAt: new Date("2025-01-01T00:00:00.000Z"),
        completedAt: null,
      })
    );
    moduleFind.mockReturnValue(
      query([{ _id: "507f1f77bcf86cd799439014", title: "Module", order: 1 }])
    );
    lessonFind.mockReturnValue(
      query([
        {
          _id: "507f1f77bcf86cd799439015",
          module: "507f1f77bcf86cd799439014",
          title: "Lesson",
          duration: 10,
          order: 1,
        },
      ])
    );
    progressFind.mockReturnValue(
      query([
        {
          lesson: "507f1f77bcf86cd799439015",
          isCompleted: true,
          completedAt,
          lastAccessedAt: completedAt,
        },
      ])
    );

    const result = await getInstructorStudentProgress({
      courseId,
      instructorId,
      studentId,
    });

    expect(result.summary).toMatchObject({
      completedLessons: 1,
      totalLessons: 1,
      completionPercentage: 100,
      lastProgressAt: completedAt,
    });
    expect(result.lessons[0]).toMatchObject({
      title: "Lesson",
      isCompleted: true,
      completedAt,
      module: { title: "Module" },
    });
    expect(enrollmentFindOne).toHaveBeenCalledWith({
      course: courseId,
      student: studentId,
      status: { $in: ["active", "completed"] },
    });
  });
});
