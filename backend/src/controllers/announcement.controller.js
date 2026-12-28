import mongoose from "mongoose";

import {
  createAnnouncement,
  getInstructorAnnouncements,
  getPlatformAnnouncements,
  getStudentCourseAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
  updateAnnouncementStatus,
} from "../services/announcement.service.js";

// COMMON PAGINATION VALIDATION
const getPagination = (req, res) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);

  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 50
  ) {
    res.status(400).json({
      success: false,
      message: "Page must be positive and limit must be between 1 and 50.",
    });

    return null;
  }

  return { page, limit };
};

// CREATE ANNOUNCEMENT
export const createAnnouncementController = async (req, res, next) => {
  try {
    const { title, message, courseId, targetAudience = "course" } = req.body;
    const isAdmin = req.user.role === "admin";
    const resolvedAudience = isAdmin ? targetAudience : "course";

    if (!["course", "students", "instructors", "everyone"].includes(resolvedAudience)) {
      return res.status(400).json({
        success: false,
        message: "Target audience must be course, students, instructors, or everyone.",
      });
    }

    if (
      typeof title !== "string" ||
      title.trim().length < 3 ||
      title.trim().length > 150 ||
      typeof message !== "string" ||
      message.trim().length < 5 ||
      message.trim().length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid title (3–150 chars) and message (5–5000 chars).",
      });
    }

    if (resolvedAudience === "course" && !mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid course for a course announcement.",
      });
    }

    const announcement = await createAnnouncement({
      title: title.trim(),
      message: message.trim(),
      courseId: resolvedAudience === "course" ? courseId : null,
      targetAudience: resolvedAudience,
      userId: req.user.id,
      role: req.user.role,
    });

    return res.status(201).json({
      success: true,
      message: "Announcement created successfully.",
      data: { announcement },
    });
  } catch (error) {
    return next(error);
  }
};

// GET INSTRUCTOR / ADMIN ANNOUNCEMENTS
export const getInstructorAnnouncementsController = async (req, res, next) => {
  try {
    const pagination = getPagination(req, res);
    if (!pagination) return;

    const result = await getInstructorAnnouncements({
      userId: req.user.id,
      role: req.user.role,
      ...pagination,
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      targetAudience:
        typeof req.query.targetAudience === "string"
          ? req.query.targetAudience
          : undefined,
      search: typeof req.query.search === "string" ? req.query.search : "",
    });

    return res.status(200).json({
      success: true,
      message: "Announcements fetched successfully.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// GET PLATFORM ANNOUNCEMENTS FOR AUTHENTICATED USER
export const getPlatformAnnouncementsController = async (req, res, next) => {
  try {
    const pagination = getPagination(req, res);
    if (!pagination) return;

    const result = await getPlatformAnnouncements({
      role: req.user.role,
      ...pagination,
    });

    return res.status(200).json({
      success: true,
      message: "Platform announcements fetched successfully.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// GET ANNOUNCEMENTS FOR ENROLLED STUDENT
export const getStudentCourseAnnouncementsController = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID.",
      });
    }

    const pagination = getPagination(req, res);
    if (!pagination) return;

    const result = await getStudentCourseAnnouncements({
      courseId,
      studentId: req.user.id,
      ...pagination,
    });

    return res.status(200).json({
      success: true,
      message: "Course announcements fetched successfully.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// UPDATE DRAFT ANNOUNCEMENT
export const updateAnnouncementController = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, message, targetAudience, courseId } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement ID.",
      });
    }

    const allowedFields =
      req.user.role === "admin"
        ? ["title", "message", "targetAudience", "courseId"]
        : ["title", "message"];

    const unexpectedFields = Object.keys(req.body).filter(
      (key) => !allowedFields.includes(key)
    );

    if (unexpectedFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Unexpected fields in update request.",
        errors: unexpectedFields,
      });
    }

    if (
      title === undefined &&
      message === undefined &&
      targetAudience === undefined &&
      courseId === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update.",
      });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" ||
        title.trim().length < 3 ||
        title.trim().length > 150)
    ) {
      return res.status(400).json({
        success: false,
        message: "Title must contain 3 to 150 characters.",
      });
    }

    if (
      message !== undefined &&
      (typeof message !== "string" ||
        message.trim().length < 5 ||
        message.trim().length > 5000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Message must contain 5 to 5000 characters.",
      });
    }

    if (
      targetAudience !== undefined &&
      !["course", "students", "instructors", "everyone"].includes(targetAudience)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid target audience.",
      });
    }

    if (courseId !== undefined && courseId !== null && !mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID.",
      });
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title.trim();
    if (message !== undefined) updateData.message = message.trim();
    if (targetAudience !== undefined) updateData.targetAudience = targetAudience;
    if (courseId !== undefined) updateData.courseId = courseId;

    const announcement = await updateAnnouncement({
      announcementId: id,
      userId: req.user.id,
      role: req.user.role,
      updateData,
    });

    return res.status(200).json({
      success: true,
      message: "Announcement updated successfully.",
      data: { announcement },
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE DRAFT ANNOUNCEMENT
export const deleteAnnouncementController = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement ID.",
      });
    }

    const result = await deleteAnnouncement({
      announcementId: id,
      userId: req.user.id,
      role: req.user.role,
    });

    return res.status(200).json({
      success: true,
      message: "Announcement draft deleted successfully.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// PUBLISH OR ARCHIVE ANNOUNCEMENT
export const updateAnnouncementStatusController = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, sendEmail = false } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement ID.",
      });
    }

    const unexpectedFields = Object.keys(req.body).filter(
      (key) => !["status", "sendEmail"].includes(key)
    );

    if (unexpectedFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Unexpected fields in status request.",
      });
    }

    if (!["published", "archived"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be published or archived.",
      });
    }

    const result = await updateAnnouncementStatus({
      announcementId: id,
      userId: req.user.id,
      role: req.user.role,
      status,
      sendEmail: Boolean(sendEmail),
    });

    return res.status(200).json({
      success: true,
      message: `Announcement ${status} successfully.`,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
