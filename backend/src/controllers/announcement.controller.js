
import mongoose from "mongoose";

import {
  createAnnouncement,
  getInstructorAnnouncements,
  getStudentCourseAnnouncements,
  updateAnnouncement,
  updateAnnouncementStatus,
} from "../services/announcement.service.js";

// CREATE ANNOUNCEMENT
export const createAnnouncementController = async (
  req,
  res,
  next
) => {
  try {
    const { title, message, courseId } = req.body;

    if (
      typeof title !== "string" ||
      title.trim().length < 3 ||
      title.trim().length > 150 ||
      typeof message !== "string" ||
      message.trim().length < 5 ||
      message.trim().length > 5000 ||
      !mongoose.isValidObjectId(courseId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid title, message and course ID.",
      });
    }

    const announcement = await createAnnouncement({
      title: title.trim(),
      message: message.trim(),
      courseId,
      userId: req.user.id,
      role: req.user.role,
    });

    return res.status(201).json({
      success: true,
      message: "Announcement created successfully.",
      data: { announcement },
    });
  } catch (error) {
    next(error);
  }
};

// GET INSTRUCTOR / ADMIN ANNOUNCEMENTS
export const getInstructorAnnouncementsController = async (
  req,
  res,
  next
) => {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 10;

    if (
      page < 1 ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination values.",
      });
    }

    const result = await getInstructorAnnouncements({
      userId: req.user.id,
      role: req.user.role,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Announcements fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// GET ANNOUNCEMENTS FOR ENROLLED STUDENT
export const getStudentCourseAnnouncementsController = async (
  req,
  res,
  next
) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID.",
      });
    }

    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 10;

    if (
      page < 1 ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination values.",
      });
    }

    const result = await getStudentCourseAnnouncements({
      courseId,
      studentId: req.user.id,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Course announcements fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE DRAFT ANNOUNCEMENT
export const updateAnnouncementController = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;
    const { title, message } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement ID.",
      });
    }

    if (
      title === undefined &&
      message === undefined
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

    const updateData = {};

    if (title !== undefined) {
      updateData.title = title.trim();
    }

    if (message !== undefined) {
      updateData.message = message.trim();
    }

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
    next(error);
  }
};

// PUBLISH OR ARCHIVE ANNOUNCEMENT
export const updateAnnouncementStatusController = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement ID.",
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
    });

    return res.status(200).json({
      success: true,
      message: `Announcement ${status} successfully.`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
