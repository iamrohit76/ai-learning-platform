import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const findOneAndUpdate = jest.fn();
const updateOne = jest.fn();

jest.unstable_mockModule("../models/Progress.js", () => ({
  default: { findOneAndUpdate, updateOne },
}));

const { recordLessonAccess } = await import("../services/progress.service.js");

describe("lesson access progress", () => {
  beforeEach(() => {
    findOneAndUpdate.mockReset();
    updateOne.mockReset();
  });

  test("creates an incomplete progress record with a last-access timestamp", async () => {
    findOneAndUpdate.mockResolvedValue({});
    const before = Date.now();

    await recordLessonAccess({
      studentId: "student-id",
      courseId: "course-id",
      moduleId: "module-id",
      lessonId: "lesson-id",
    });

    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { student: "student-id", lesson: "lesson-id" },
      {
        $set: expect.objectContaining({
          course: "course-id",
          module: "module-id",
          lastAccessedAt: expect.any(Date),
        }),
        $setOnInsert: { isCompleted: false, completedAt: null },
      },
      {
        upsert: true,
        returnDocument: "after",
        setDefaultsOnInsert: true,
      }
    );
    const timestamp = findOneAndUpdate.mock.calls[0][1].$set.lastAccessedAt.getTime();
    expect(timestamp).toBeGreaterThanOrEqual(before);
    expect(timestamp).toBeLessThanOrEqual(Date.now());
  });

  test("retries an access update when simultaneous upserts collide", async () => {
    findOneAndUpdate.mockRejectedValue({ code: 11000 });
    updateOne.mockResolvedValue({ acknowledged: true });

    await recordLessonAccess({
      studentId: "student-id",
      courseId: "course-id",
      moduleId: "module-id",
      lessonId: "lesson-id",
    });

    expect(updateOne).toHaveBeenCalledWith(
      { student: "student-id", lesson: "lesson-id" },
      { $set: expect.objectContaining({ course: "course-id", module: "module-id" }) }
    );
  });
});
