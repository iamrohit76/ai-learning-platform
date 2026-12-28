import { afterEach, describe, expect, jest, test } from "@jest/globals";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";
import User from "../models/User.js";
import { searchCourses } from "../services/search.service.js";

describe("student course catalogue search", () => {
  afterEach(() => jest.restoreAllMocks());

  test("popularity sorting uses real active and completed enrollments and published curriculum counts", async () => {
    const courseId = "507f1f77bcf86cd799439011";
    const instructorId = "507f1f77bcf86cd799439012";
    const moduleId = "507f1f77bcf86cd799439013";
    jest.spyOn(Course, "countDocuments").mockResolvedValue(1);
    jest.spyOn(Course, "distinct").mockResolvedValue(["Web Development"]);
    const aggregate = jest.spyOn(Course, "aggregate").mockResolvedValue([
      {
        _id: courseId,
        title: "Published React Course",
        instructor: instructorId,
        enrollmentCount: 4,
      },
    ]);
    jest.spyOn(User, "find").mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          { _id: instructorId, name: "Instructor", profile: { avatar: "" } },
        ]),
      }),
    });
    jest.spyOn(Module, "find").mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([{ _id: moduleId, course: courseId }]),
      }),
    });
    jest.spyOn(Lesson, "aggregate").mockResolvedValue([{ _id: moduleId, total: 3 }]);
    const enrollmentAggregate = jest
      .spyOn(Enrollment, "aggregate")
      .mockResolvedValue([
        { _id: courseId, total: 4, active: 3, completed: 1 },
      ]);

    const result = await searchCourses({
      query: { sort: "popular", page: "1", limit: "12" },
      user: { id: "507f1f77bcf86cd799439014", role: "student" },
    });

    expect(Course.countDocuments).toHaveBeenCalledWith({ status: "published" });
    expect(Course.distinct).toHaveBeenCalledWith("category", {
      status: "published",
    });
    expect(aggregate.mock.calls[0][0][0]).toEqual({
      $match: { status: "published" },
    });
    expect(enrollmentAggregate.mock.calls[0][0][0]).toEqual({
      $match: {
        course: { $in: [courseId] },
        status: { $in: ["active", "completed"] },
      },
    });
    expect(result.results[0]).toMatchObject({
      title: "Published React Course",
      popularity: 4,
      stats: {
        modules: 1,
        lessons: 3,
        enrollments: 4,
        activeEnrollments: 3,
        completedEnrollments: 1,
      },
      instructor: { name: "Instructor" },
    });
  });
});
