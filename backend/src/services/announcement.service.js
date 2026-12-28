import Announcement from "../models/Announcement.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { emitNotificationToUser } from "../socket/notification.socket.js";
import { isEmailConfigured, sendAnnouncementEmail } from "./email.service.js";

// COMMON HELPERS
const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validatePagination = (page, limit) => {
  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 50
  ) {
    throw createError(
      "Page must be positive and limit must be between 1 and 50.",
      400
    );
  }
};

const validateManagementRole = (role) => {
  if (!["admin", "instructor"].includes(role)) {
    throw createError("You are not authorized.", 403);
  }
};

// CREATE ANNOUNCEMENT
export const createAnnouncement = async ({
  title,
  message,
  courseId = null,
  targetAudience = "course",
  userId,
  role,
}) => {
  validateManagementRole(role);

  const audience = role === "admin" ? targetAudience : "course";

  if (!["course", "students", "instructors", "everyone"].includes(audience)) {
    throw createError("Invalid target audience.", 400);
  }

  if (audience === "course") {
    if (!courseId) {
      throw createError("Course ID is required for course announcements.", 400);
    }

    const courseFilter = { _id: courseId };
    if (role !== "admin") {
      courseFilter.instructor = userId;
    }

    const course = await Course.findOne(courseFilter).lean();
    if (!course) {
      throw createError("Course not found or access denied.", 404);
    }
  }

  return Announcement.create({
    title,
    message,
    targetAudience: audience,
    course: audience === "course" ? courseId : null,
    instructor: userId,
    status: "draft",
  });
};

// GET INSTRUCTOR OR ADMIN ANNOUNCEMENTS
export const getInstructorAnnouncements = async ({
  userId,
  role,
  page = 1,
  limit = 10,
  status,
  targetAudience,
  search = "",
}) => {
  validateManagementRole(role);
  validatePagination(page, limit);

  const filter = role === "admin" ? {} : { instructor: userId };

  if (status && ["draft", "published", "archived"].includes(status)) {
    filter.status = status;
  }
  if (
    role === "admin" &&
    targetAudience &&
    ["course", "students", "instructors", "everyone"].includes(targetAudience)
  ) {
    filter.targetAudience = targetAudience;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ title: regex }, { message: regex }];
  }

  const skip = (page - 1) * limit;

  const [announcements, total] = await Promise.all([
    Announcement.find(filter)
      .populate("course", "title")
      .populate("instructor", "name email role")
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
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

// GET PLATFORM ANNOUNCEMENTS FOR CURRENT USER ROLE
export const getPlatformAnnouncements = async ({
  role,
  page = 1,
  limit = 10,
}) => {
  validatePagination(page, limit);

  const allowedAudiences =
    role === "student"
      ? ["students", "everyone"]
      : role === "instructor"
      ? ["instructors", "everyone"]
      : ["students", "instructors", "everyone"];

  const filter = {
    status: "published",
    targetAudience: { $in: allowedAudiences },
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
      totalPages: Math.max(1, Math.ceil(total / limit)),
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
  validatePagination(page, limit);

  const enrollment = await Enrollment.findOne({
    course: courseId,
    student: studentId,
    status: { $in: ["active", "completed"] },
  }).lean();

  if (!enrollment) {
    throw createError("You are not enrolled in this course.", 403);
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
  validateManagementRole(role);

  const filter = { _id: announcementId };
  if (role !== "admin") {
    filter.instructor = userId;
  }

  const announcement = await Announcement.findOne(filter);
  if (!announcement) {
    throw createError("Announcement not found.", 404);
  }

  if (announcement.status === "archived") {
    throw createError("Archived announcements cannot be updated.", 400);
  }

  if (announcement.status === "published") {
    throw createError("Published announcements cannot be edited.", 400);
  }

  if (updateData.title !== undefined) announcement.title = updateData.title;
  if (updateData.message !== undefined) announcement.message = updateData.message;

  if (role === "admin" && updateData.targetAudience !== undefined) {
    announcement.targetAudience = updateData.targetAudience;
    if (updateData.targetAudience === "course") {
      if (updateData.courseId) {
        const course = await Course.findById(updateData.courseId).lean();
        if (!course) throw createError("Course not found.", 404);
        announcement.course = updateData.courseId;
      } else if (!announcement.course) {
        throw createError("Course ID is required for course announcements.", 400);
      }
    } else {
      announcement.course = null;
    }
  }

  await announcement.save();

  return announcement;
};

// DELETE DRAFT ANNOUNCEMENT
export const deleteAnnouncement = async ({ announcementId, userId, role }) => {
  validateManagementRole(role);

  const filter = { _id: announcementId };
  if (role !== "admin") filter.instructor = userId;

  const announcement = await Announcement.findOne(filter);
  if (!announcement) {
    throw createError("Announcement not found.", 404);
  }
  if (announcement.status !== "draft") {
    throw createError(
      "Only draft announcements can be deleted. Deactivate or archive published announcements instead.",
      409
    );
  }

  await announcement.deleteOne();
  return { deletedId: announcementId };
};

// UPDATE ANNOUNCEMENT STATUS (WITH DUPLICATE-NOTIFICATION GUARD)
export const updateAnnouncementStatus = async ({
  announcementId,
  userId,
  role,
  status,
  sendEmail = false,
}) => {
  validateManagementRole(role);

  const filter = { _id: announcementId };
  if (role !== "admin") {
    filter.instructor = userId;
  }

  const announcement = await Announcement.findOne(filter);
  if (!announcement) {
    throw createError("Announcement not found.", 404);
  }

  if (announcement.status === "archived") {
    throw createError("Archived announcements cannot be changed.", 400);
  }

  if (announcement.status === "published" && status === "published") {
    throw createError("Announcement is already published.", 400);
  }

  if (!["published", "archived"].includes(status)) {
    throw createError("Invalid announcement status.", 400);
  }

  const shouldSendNotifications =
    status === "published" && !announcement.notificationsSentAt;

  announcement.status = status;
  if (status === "published") {
    announcement.publishedAt = new Date();
  }
  if (shouldSendNotifications) {
    announcement.notificationsSentAt = new Date();
  }

  await announcement.save();

  let notificationsCreated = 0;
  let emailsSent = 0;
  let notificationError = null;

  // Send notifications ONCE per announcement (prevent duplicates)
  if (shouldSendNotifications) {
    try {
      let recipientUsers = [];

      if (announcement.targetAudience === "course" && announcement.course) {
        const enrollments = await Enrollment.find({
          course: announcement.course,
          status: { $in: ["active", "completed"] },
        })
          .select("student")
          .lean();
        const studentIds = [...new Set(enrollments.map((e) => e.student.toString()))];
        recipientUsers = studentIds.length
          ? await User.find({ _id: { $in: studentIds }, accountStatus: "active" })
              .select("_id email")
              .lean()
          : [];
      } else {
        const userFilter = { accountStatus: "active" };
        if (announcement.targetAudience === "students") userFilter.role = "student";
        if (announcement.targetAudience === "instructors") userFilter.role = "instructor";
        if (announcement.targetAudience === "everyone") {
          userFilter.role = { $in: ["student", "instructor"] };
        }
        recipientUsers = await User.find(userFilter).select("_id email").lean();
      }

      const uniqueRecipients = recipientUsers.filter(
        (user) => user._id.toString() !== userId.toString()
      );

      const notifTitle =
        announcement.targetAudience === "course"
          ? "New Course Announcement"
          : "Platform Announcement";

      const notifications = uniqueRecipients.map((recipient) => ({
        recipient: recipient._id,
        sender: userId,
        title: notifTitle,
        message: announcement.title,
        type: "announcement",
        relatedId: announcement._id,
        relatedModel: "Announcement",
      }));

      if (notifications.length > 0) {
        const savedNotifications = await Notification.insertMany(notifications);
        notificationsCreated = savedNotifications.length;

        for (const notification of savedNotifications) {
          emitNotificationToUser(notification.recipient.toString(), notification);
        }
      }

      if (sendEmail && isEmailConfigured() && uniqueRecipients.length > 0) {
        try {
          const mailResult = await sendAnnouncementEmail({
            recipients: uniqueRecipients.map((u) => u.email),
            title: announcement.title,
            message: announcement.message,
          });
          emailsSent = mailResult.sent;
        } catch (mailError) {
          console.error("Announcement email dispatch error:", mailError.message);
          notificationError =
            "Announcement published and in-app notifications sent, but email delivery failed.";
        }
      }
    } catch (error) {
      console.error("Announcement notification error:", error.message);
      notificationError =
        "Announcement published, but some notifications may not have been created.";
    }
  }

  return {
    announcement,
    notificationsCreated,
    emailsSent,
    notificationError,
  };
};
