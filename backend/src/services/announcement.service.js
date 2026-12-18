
import mongoose from "mongoose";

import Announcement from "../models/Announcement.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Notification from "../models/Notification.js";
import { emitNotificationToUser } from "../socket/notification.socket.js";

// CREATE ANNOUNCEMENT
export const createAnnouncement = async ({
  title,
  message,
  courseId,
  userId,
  role,
}) => {
  const courseFilter = { _id: courseId };

  if (role !== "admin") {
    courseFilter.instructor = userId;
  }

  const course = await Course.findOne(courseFilter).lean();

  if (!course) {
    const error = new Error("Course not found or access denied.");
    error.statusCode = 404;
    throw error;
  }

  return Announcement.create({
    title,
    message,
    course: courseId,
    instructor: userId,
    status: "draft",
  });
};

// GET INSTRUCTOR ANNOUNCEMENTS
export const getInstructorAnnouncements = async ({
  userId,
  role,
  page = 1,
  limit = 10,
}) => {
  const filter = role === "admin" ? {} : { instructor: userId };
  const skip = (page - 1) * limit;

  const [announcements, total] = await Promise.all([
    Announcement.find(filter)
      .populate("course", "title")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Announcement.countDocuments(filter),
  ]);

  return {
    announcements,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET ANNOUNCEMENTS FOR ENROLLED STUDENT
export const getStudentCourseAnnouncements = async ({
  courseId,
  studentId,
  page = 1,
  limit = 10,
}) => {
  const enrollment = await Enrollment.findOne({
    course: courseId,
    student: studentId,
    status: { $in: ["active", "completed"] },
  }).lean();

  if (!enrollment) {
    const error = new Error("You are not enrolled in this course.");
    error.statusCode = 403;
    throw error;
  }

  const filter = {
    course: courseId,
    status: "published",
  };

  const skip = (page - 1) * limit;

  const [announcements, total] = await Promise.all([
    Announcement.find(filter)
      .populate("instructor", "name")
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Announcement.countDocuments(filter),
  ]);

  return {
    announcements,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// UPDATE ANNOUNCEMENT
export const updateAnnouncement = async ({
  announcementId,
  userId,
  role,
  updateData,
}) => {
  const filter = { _id: announcementId };

  if (role !== "admin") {
    filter.instructor = userId;
  }

  const announcement = await Announcement.findOne(filter);

  if (!announcement) {
    const error = new Error("Announcement not found.");
    error.statusCode = 404;
    throw error;
  }

  if (announcement.status === "archived") {
    const error = new Error("Archived announcements cannot be updated.");
    error.statusCode = 400;
    throw error;
  }

  if (announcement.status === "published") {
    const error = new Error(
      "Published announcements cannot be edited."
    );
    error.statusCode = 400;
    throw error;
  }

  if (updateData.title !== undefined) {
    announcement.title = updateData.title;
  }

  if (updateData.message !== undefined) {
    announcement.message = updateData.message;
  }

  await announcement.save();

  return announcement;
};

// UPDATE ANNOUNCEMENT STATUS

export const updateAnnouncementStatus = async ({
  announcementId,
  userId,
  role,
  status,
}) => {
  const filter = { _id: announcementId };

  if (role !== "admin") {
    filter.instructor = userId;
  }

  const announcement = await Announcement.findOne(filter);

  if (!announcement) {
    const error = new Error("Announcement not found.");
    error.statusCode = 404;
    throw error;
  }

  if (announcement.status === "archived") {
    const error = new Error("Archived announcements cannot be changed.");
    error.statusCode = 400;
    throw error;
  }

  if (announcement.status === "published") {
    const error = new Error("Announcement is already published.");
    error.statusCode = 400;
    throw error;
  }

  if (!["published", "archived"].includes(status)) {
    const error = new Error("Invalid announcement status.");
    error.statusCode = 400;
    throw error;
  }

  announcement.status = status;

  if (status === "published") {
    announcement.publishedAt = new Date();
  }

  await announcement.save();

  let notificationsCreated = 0;
  let notificationError = null;

  // Notify enrolled students after publication.
  if (status === "published") {
    try {
      const enrollments = await Enrollment.find({
        course: announcement.course,
        status: { $in: ["active", "completed"] },
      })
        .select("student")
        .lean();

      const notifications = enrollments.map((enrollment) => ({
        recipient: enrollment.student,
        sender: userId,
        title: "New Course Announcement",
        message: announcement.title,
        type: "announcement",
        relatedId: announcement._id,
        relatedModel: "Announcement",
      }));

      if (notifications.length > 0) {
        // First save notifications in MongoDB.
        const savedNotifications = await Notification.insertMany(
          notifications
        );

        // Then emit notifications to each student's private room.
        for (const notification of savedNotifications) {
          emitNotificationToUser(
            notification.recipient.toString(),
            notification
          );
        }

        notificationsCreated = savedNotifications.length;
      }
    } catch (error) {
      console.error(
        "Announcement notification error:",
        error.message
      );

      notificationError =
        "Announcement published, but notifications could not be created.";
    }
  }

  return {
    announcement,
    notificationsCreated,
    notificationError,
  };
};

