import { describe, expect, test } from "@jest/globals";
import {
  createModuleSchema,
  updateModuleSchema,
} from "../validators/module.validator.js";
import {
  createLessonSchema,
  updateLessonSchema,
} from "../validators/lesson.validator.js";
import {
  createMaterialSchema,
  updateMaterialSchema,
} from "../validators/material.validator.js";
import { createCourseSchema } from "../validators/course.validator.js";

describe("Instructor content publication", () => {
  test("module create and update accept validated publication status", () => {
    expect(
      createModuleSchema.parse({ title: "Course basics", order: 1 }).isPublished
    ).toBe(false);
    expect(
      createModuleSchema.safeParse({
        title: "Course basics",
        order: 1,
        isPublished: true,
      }).success
    ).toBe(true);
    expect(updateModuleSchema.safeParse({ isPublished: false }).success).toBe(true);
    expect(updateModuleSchema.safeParse({ isPublished: "true" }).success).toBe(false);
  });

  test("lesson create and update accept validated publication status", () => {
    const lesson = {
      title: "First lesson",
      order: 1,
      content: "Lesson content with useful details.",
    };
    expect(createLessonSchema.parse(lesson).isPublished).toBe(false);
    expect(createLessonSchema.safeParse({ ...lesson, isPublished: true }).success).toBe(true);
    expect(updateLessonSchema.safeParse({ isPublished: false }).success).toBe(true);
    expect(updateLessonSchema.safeParse({ isPublished: "true" }).success).toBe(false);
  });

  test("new lessons require written content or a video URL", () => {
    expect(
      createLessonSchema.safeParse({ title: "Empty lesson", order: 1 }).success
    ).toBe(false);
    expect(
      createLessonSchema.safeParse({
        title: "Video lesson",
        order: 1,
        videoUrl: "https://example.com/lesson.mp4",
      }).success
    ).toBe(true);
  });

  test("material publishing accepts multipart boolean values and validates updates", () => {
    const legacyUpload = createMaterialSchema.safeParse({
      title: "Course notes",
      courseId: "507f1f77bcf86cd799439011",
    });
    expect(legacyUpload.success).toBe(true);
    if (legacyUpload.success) expect(legacyUpload.data.isPublished).toBe(false);

    const upload = createMaterialSchema.safeParse({
      title: "Course notes",
      courseId: "507f1f77bcf86cd799439011",
      isPublished: "true",
    });
    expect(upload.success).toBe(true);
    if (upload.success) expect(upload.data.isPublished).toBe(true);

    expect(updateMaterialSchema.safeParse({ isPublished: false }).success).toBe(true);
    expect(updateMaterialSchema.safeParse({ isPublished: "false" }).success).toBe(true);
    expect(updateMaterialSchema.safeParse({ isPublished: "sometimes" }).success).toBe(false);
    expect(updateMaterialSchema.safeParse({}).success).toBe(false);
  });

  test("course short descriptions are supported without breaking existing course payloads", () => {
    const course = createCourseSchema.parse({
      title: "Course title",
      description: "A full course description with enough detail.",
      category: "Programming",
    });
    expect(course.shortDescription).toBe("");
    expect(
      createCourseSchema.safeParse({
        title: "Course title",
        description: "A full course description with enough detail.",
        shortDescription: "A concise course summary.",
        category: "Programming",
      }).success
    ).toBe(true);
  });
});
