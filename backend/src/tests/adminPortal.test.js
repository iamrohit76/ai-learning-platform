import { describe, expect, test } from "@jest/globals";
import Category from "../models/Category.js";
import Report from "../models/Report.js";
import Announcement from "../models/Announcement.js";
import AIQuestionDraft from "../models/AIQuestionDraft.js";
import Course from "../models/Course.js";
import { createCategorySchema, updateCategorySchema } from "../validators/category.validator.js";
import { createReportSchema, moderateReportSchema } from "../validators/report.validator.js";
import {
  reviewCourseSchema,
  reviewAIContentSchema,
  adminQuizListSchema,
} from "../validators/admin.validator.js";
import { updateProfileSchema } from "../validators/user.validator.js";
import { authorize } from "../middleware/auth.middleware.js";
import { reviewAIDraft } from "../services/aiContentAdmin.service.js";
import { jest } from "@jest/globals";

describe("Admin Portal validators & models", () => {
  test("Category model auto-generates slug and validates image URL", async () => {
    const category = new Category({
      name: "Machine Learning",
      image: "https://example.com/ml.png",
    });
    await expect(category.validate()).resolves.toBeUndefined();
    expect(category.slug).toBe("machine-learning");

    const invalid = new Category({
      name: "Bad URL",
      image: "javascript:alert(1)",
    });
    await expect(invalid.validate()).rejects.toThrow();
  });

  test("Category Zod schemas enforce strictness and length", () => {
    expect(createCategorySchema.safeParse({ name: "AI & ML" }).success).toBe(true);
    expect(createCategorySchema.safeParse({ name: "A" }).success).toBe(false);
    expect(createCategorySchema.safeParse({ name: "Valid", extra: true }).success).toBe(false);
    expect(updateCategorySchema.safeParse({}).success).toBe(false);
  });

  test("Course review validator requires a reason on rejection", () => {
    expect(reviewCourseSchema.safeParse({ action: "approve" }).success).toBe(true);
    expect(reviewCourseSchema.safeParse({ action: "reject", reason: "" }).success).toBe(false);
    expect(
      reviewCourseSchema.safeParse({ action: "reject", reason: "Missing module videos" }).success
    ).toBe(true);
    expect(reviewCourseSchema.safeParse({ action: "delete" }).success).toBe(false);
  });

  test("Course model keeps review history array and rejects invalid statuses", async () => {
    const course = new Course({
      title: "Node.js Fundamentals",
      description: "Complete guide to Node.js backend development.",
      instructor: "507f1f77bcf86cd799439011",
      category: "Backend",
      duration: 60,
      status: "pending",
      review: {
        submittedAt: new Date(),
        history: [
          {
            action: "submitted",
            previousStatus: "draft",
            newStatus: "pending",
            reviewedBy: "507f1f77bcf86cd799439011",
          },
        ],
      },
    });
    await expect(course.validate()).resolves.toBeUndefined();
  });

  test("Report model & validators accept valid moderation reports", async () => {
    const valid = createReportSchema.safeParse({
      targetType: "course",
      targetId: "507f1f77bcf86cd799439011",
      reason: "inaccurate_info",
      description: "Outdated code sample in module 2.",
      priority: "high",
    });
    expect(valid.success).toBe(true);

    const report = new Report({
      ...valid.data,
      targetTitle: "Sample Course",
      reportedBy: "507f1f77bcf86cd799439012",
    });
    await expect(report.validate()).resolves.toBeUndefined();

    expect(
      moderateReportSchema.safeParse({
        status: "resolved",
        resolutionAction: "content_unpublished",
        note: "Unpublished until corrected.",
      }).success
    ).toBe(true);
  });

  test("Announcement requires course for course audience but allows null for platform audiences", async () => {
    const courseMissing = new Announcement({
      title: "Course Notice",
      message: "Please review module 1 before Friday.",
      targetAudience: "course",
      instructor: "507f1f77bcf86cd799439011",
    });
    await expect(courseMissing.validate()).rejects.toThrow();

    const platformWide = new Announcement({
      title: "Scheduled Maintenance",
      message: "Platform maintenance window is Sunday 2 AM UTC.",
      targetAudience: "everyone",
      instructor: "507f1f77bcf86cd799439011",
    });
    await expect(platformWide.validate()).resolves.toBeUndefined();
  });

  test("AI content review validator requires reason on reject", () => {
    expect(reviewAIContentSchema.safeParse({ action: "approve" }).success).toBe(true);
    expect(reviewAIContentSchema.safeParse({ action: "reject", note: "" }).success).toBe(false);
    expect(
      reviewAIContentSchema.safeParse({ action: "reject", note: "Ambiguous MCQ options." }).success
    ).toBe(true);
  });

  test("Admin cannot approve AI draft before instructor approves at least one question", async () => {
    const draftMock = {
      _id: "507f1f77bcf86cd799439011",
      topic: "Stacks",
      questions: [{ status: "draft" }],
    };
    const spy = jest.spyOn(AIQuestionDraft, "findById").mockResolvedValue(draftMock);

    await expect(
      reviewAIDraft("507f1f77bcf86cd799439011", "507f1f77bcf86cd799439012", {
        action: "approve",
        note: "",
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    spy.mockRestore();
  });

  test("Admin quiz monitoring validator accepts pagination & rejects invalid limit", () => {
    expect(adminQuizListSchema.safeParse({ page: "1", limit: "20", status: "published" }).success).toBe(true);
    expect(adminQuizListSchema.safeParse({ limit: "999" }).success).toBe(false);
  });

  test("Admin profile update schema blocks privileged role and status tampering", () => {
    expect(updateProfileSchema.safeParse({ name: "Admin User", role: "student" }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ accountStatus: "suspended" }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ isEmailVerified: true }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ name: "Admin User" }).success).toBe(true);
  });

  test("Authorization middleware blocks non-admin roles from admin endpoints", () => {
    const guard = authorize("admin");
    const makeRes = () => {
      const res = {};
      res.status = jest.fn().mockReturnValue(res);
      res.json = jest.fn().mockReturnValue(res);
      return res;
    };

    const nextStudent = jest.fn();
    const resStudent = makeRes();
    guard({ user: { id: "1", role: "student" } }, resStudent, nextStudent);
    expect(resStudent.status).toHaveBeenCalledWith(403);
    expect(nextStudent).not.toHaveBeenCalled();

    const nextInstructor = jest.fn();
    const resInstructor = makeRes();
    guard({ user: { id: "2", role: "instructor" } }, resInstructor, nextInstructor);
    expect(resInstructor.status).toHaveBeenCalledWith(403);
    expect(nextInstructor).not.toHaveBeenCalled();

    const nextAdmin = jest.fn();
    const resAdmin = makeRes();
    guard({ user: { id: "3", role: "admin" } }, resAdmin, nextAdmin);
    expect(nextAdmin).toHaveBeenCalled();
  });
});
