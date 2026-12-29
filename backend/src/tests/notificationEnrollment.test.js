import { afterEach, expect, jest, test } from "@jest/globals";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import Enrollment from "../models/Enrollment.js";
import Module from "../models/Module.js";
import Lesson from "../models/Lesson.js";
import Progress from "../models/Progress.js";
import Course from "../models/Course.js";
import { getAdminEnrollments } from "../services/adminEnrollment.service.js";
import {
  getUserNotifications, markNotificationAsRead,
  markAllNotificationsAsRead, deleteNotification,
} from "../services/notification.service.js";

afterEach(() => jest.restoreAllMocks());

// Keep Mongoose query construction intact and intercept only execution.
function queryResult(model, rows) {
  return jest.spyOn(model.Query.prototype, "exec").mockResolvedValue(rows);
}

const target = { userId: "alice", notificationId: "notice" };

test.each([[0, 5], [1.5, 10], [1, 0], [1, 51], [1, 2.5]])(
  "rejects notification page %s and limit %s", async (page, limit) => {
    await expect(getUserNotifications({ ...target, page, limit }))
      .rejects.toMatchObject({ statusCode: 400 });
  }
);

test("notification pages are newest first with a separate unread count", async () => {
  const find = queryResult(Notification, [{ title: "Reminder" }]);
  const count = jest.spyOn(Notification, "countDocuments")
    .mockResolvedValueOnce(21).mockResolvedValueOnce(4);
  const result = await getUserNotifications({ ...target, page: 2 });
  const query = find.mock.contexts[0];
  expect(query.getFilter()).toEqual({ recipient: "alice" });
  expect(query.getOptions()).toMatchObject({ skip: 10, limit: 10, sort: { createdAt: -1 } });
  expect(count).toHaveBeenCalledWith({ recipient: "alice", isRead: false });
  expect(result).toEqual({
    notifications: [{ title: "Reminder" }], unreadCount: 4,
    pagination: { page: 2, limit: 10, total: 21, totalPages: 3 },
  });
});

test.each([
  ["findOne", markNotificationAsRead],
  ["findOneAndDelete", deleteNotification],
])("%s restricts access to the recipient", async (method, action) => {
  const lookup = jest.spyOn(Notification, method).mockResolvedValue(null);
  await expect(action(target)).rejects.toMatchObject({ statusCode: 404 });
  expect(lookup).toHaveBeenCalledWith({ recipient: "alice", _id: "notice" });
});

test("reading twice preserves the first timestamp and saves once", async () => {
  const notice = { isRead: false, save: jest.fn() };
  jest.spyOn(Notification, "findOne").mockResolvedValue(notice);
  await markNotificationAsRead(target);
  const first = notice.readAt;
  expect(first).toBeInstanceOf(Date);
  await markNotificationAsRead(target);
  expect(notice.isRead).toBe(true);
  expect(notice.readAt).toBe(first);
  expect(notice.save).toHaveBeenCalledTimes(1);
});

test("mark all only changes unread messages of the current user", async () => {
  const update = jest.spyOn(Notification, "updateMany").mockResolvedValue({ modifiedCount: 3 });
  await expect(markAllNotificationsAsRead(target)).resolves.toEqual({ modifiedCount: 3 });
  expect(update).toHaveBeenCalledWith(
    { recipient: "alice", isRead: false },
    { $set: { isRead: true, readAt: expect.any(Date) } }
  );
});

test.each([{ status: "pending" }, { instructorId: "bad" }, { courseId: "bad" }])(
  "admin enrollments reject invalid filters %j", async filter => {
    await expect(getAdminEnrollments(filter)).rejects.toMatchObject({ statusCode: 400 });
  }
);

test("an instructor filter excludes courses owned by someone else", async () => {
  const id = () => new mongoose.Types.ObjectId();
  queryResult(Course, [id()]);
  const find = queryResult(Enrollment, []);
  jest.spyOn(Enrollment, "countDocuments").mockResolvedValue(0);
  const result = await getAdminEnrollments({
    instructorId: String(id()), courseId: String(id()), limit: "100", page: "-1",
  });
  expect(find.mock.contexts[0].getFilter()).toEqual({ course: { $in: [] } });
  expect(result.pagination).toEqual({ page: 1, limit: 50, total: 0, totalPages: 0 });
});

test("progress deduplicates completions and separates students and empty courses", async () => {
  const row = (student, course) => ({ student: { _id: student }, course: { _id: course } });
  queryResult(Enrollment, [row("a", "c"), row("b", "c"), row("a", "empty")]);
  jest.spyOn(Enrollment, "countDocuments").mockResolvedValue(3);
  const modules = queryResult(Module, [{ _id: "m", course: "c" }]);
  const lessons = queryResult(Lesson, [1, 2, 3].map(_id => ({ _id, module: "m" })));
  const completed = { student: "a", course: "c", lesson: 1, isCompleted: true };
  queryResult(Progress, [
    { ...completed, lastAccessedAt: new Date(10) },
    { ...completed, lastAccessedAt: new Date(5) },
    { ...completed, lesson: 2, isCompleted: false, lastAccessedAt: new Date(20) },
  ]);
  const { enrollments } = await getAdminEnrollments({});
  for (const spy of [modules, lessons]) {
    expect(spy.mock.contexts[0].getFilter().isPublished).toBe(true);
  }
  expect(enrollments[0].progress).toEqual({
    totalLessons: 3, completedLessons: 1, percentage: 33, lastProgressAt: new Date(20),
  });
  expect(enrollments[1].progress).toMatchObject({ percentage: 0, lastProgressAt: null });
  expect(enrollments[2].progress.percentage).toBeNull();
});
