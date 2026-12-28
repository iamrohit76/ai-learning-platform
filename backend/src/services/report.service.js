import mongoose from "mongoose";
import Report from "../models/Report.js";
import Course from "../models/Course.js";
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";
import LearningMaterial from "../models/LearningMaterial.js";
import Quiz from "../models/Quiz.js";
import User from "../models/User.js";
import { createNotification } from "./notification.service.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const resolveTarget = async (targetType, targetId) => {
  if (!mongoose.isValidObjectId(targetId)) {
    throw createError("Invalid target resource ID.", 400);
  }

  if (targetType === "course") {
    const course = await Course.findById(targetId).select("title instructor status").lean();
    if (!course) throw createError("Reported course not found.", 404);
    return { targetTitle: course.title, courseId: course._id, ownerId: course.instructor };
  }

  if (targetType === "lesson") {
    const lesson = await Lesson.findById(targetId).select("title module isPublished").lean();
    if (!lesson) throw createError("Reported lesson not found.", 404);
    const mod = await Module.findById(lesson.module).select("course").lean();
    const course = mod ? await Course.findById(mod.course).select("instructor").lean() : null;
    return { targetTitle: lesson.title, courseId: mod?.course || null, ownerId: course?.instructor || null };
  }

  if (targetType === "material") {
    const material = await LearningMaterial.findById(targetId).select("title course uploadedBy isPublished").lean();
    if (!material) throw createError("Reported learning material not found.", 404);
    return { targetTitle: material.title, courseId: material.course, ownerId: material.uploadedBy };
  }

  if (targetType === "quiz") {
    const quiz = await Quiz.findById(targetId).select("title course instructor status").lean();
    if (!quiz) throw createError("Reported quiz not found.", 404);
    return { targetTitle: quiz.title, courseId: quiz.course || null, ownerId: quiz.instructor };
  }

  if (targetType === "user") {
    const user = await User.findById(targetId).select("name role accountStatus").lean();
    if (!user) throw createError("Reported user not found.", 404);
    return { targetTitle: user.name, courseId: null, ownerId: user._id };
  }

  throw createError("Unsupported report target type.", 400);
};

export const createReport = async (data, reporterId) => {
  const { targetTitle, courseId } = await resolveTarget(data.targetType, data.targetId);

  const existingOpen = await Report.findOne({
    targetType: data.targetType,
    targetId: data.targetId,
    reportedBy: reporterId,
    status: { $in: ["open", "under_review"] },
  }).lean();

  if (existingOpen) {
    throw createError("You already have an active report for this item.", 409);
  }

  const report = await Report.create({
    targetType: data.targetType,
    targetId: data.targetId,
    targetTitle,
    course: courseId,
    reportedBy: reporterId,
    reason: data.reason,
    description: data.description || "",
    priority: data.priority || "medium",
    status: "open",
    history: [
      {
        action: "Report submitted",
        status: "open",
        resolutionAction: "none",
        note: data.description || "",
        performedBy: reporterId,
        performedAt: new Date(),
      },
    ],
  });

  return report;
};

export const getAdminReports = async ({
  page = 1,
  limit = 20,
  search = "",
  status,
  targetType,
  priority,
  reason,
} = {}) => {
  const filter = {};
  if (status) filter.status = status;
  if (targetType) filter.targetType = targetType;
  if (priority) filter.priority = priority;
  if (reason) filter.reason = reason;
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ targetTitle: regex }, { description: regex }, { resolutionNote: regex }];
  }

  const skip = (page - 1) * limit;

  const [reports, total, statusAgg] = await Promise.all([
    Report.find(filter)
      .populate("reportedBy", "name email role")
      .populate("reviewedBy", "name email")
      .populate("course", "title status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Report.countDocuments(filter),
    Report.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const counts = Object.fromEntries(statusAgg.map((row) => [row._id, row.count]));

  return {
    reports,
    summary: {
      total: Object.values(counts).reduce((sum, n) => sum + n, 0),
      open: counts.open ?? 0,
      underReview: counts.under_review ?? 0,
      resolved: counts.resolved ?? 0,
      dismissed: counts.dismissed ?? 0,
    },
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getAdminReportById = async (reportId) => {
  if (!mongoose.isValidObjectId(reportId)) {
    throw createError("Invalid report ID.", 400);
  }

  const report = await Report.findById(reportId)
    .populate("reportedBy", "name email role accountStatus")
    .populate("reviewedBy", "name email")
    .populate("course", "title category status instructor")
    .populate("history.performedBy", "name email role")
    .lean();

  if (!report) {
    throw createError("Report not found.", 404);
  }

  let targetPreview = null;
  if (report.targetType === "course") {
    targetPreview = await Course.findById(report.targetId)
      .select("title description category difficulty status thumbnail instructor")
      .populate("instructor", "name email")
      .lean();
  } else if (report.targetType === "lesson") {
    targetPreview = await Lesson.findById(report.targetId)
      .select("title description content duration isPublished order")
      .lean();
  } else if (report.targetType === "material") {
    targetPreview = await LearningMaterial.findById(report.targetId)
      .select("title description fileName fileType fileSize isPublished")
      .lean();
  } else if (report.targetType === "quiz") {
    targetPreview = await Quiz.findById(report.targetId)
      .select("title description status duration totalMarks passingMarks instructor")
      .populate("instructor", "name email")
      .lean();
  } else if (report.targetType === "user") {
    targetPreview = await User.findById(report.targetId)
      .select("name email role accountStatus isEmailVerified createdAt")
      .lean();
  }

  return { report, targetPreview };
};

export const moderateReport = async (reportId, adminId, { status, resolutionAction, note }) => {
  if (!mongoose.isValidObjectId(reportId)) {
    throw createError("Invalid report ID.", 400);
  }

  const report = await Report.findById(reportId);
  if (!report) {
    throw createError("Report not found.", 404);
  }

  let actionExecuted = resolutionAction || "none";
  let ownerId = null;

  try {
    const resolved = await resolveTarget(report.targetType, report.targetId.toString());
    ownerId = resolved.ownerId;
  } catch {
    ownerId = null;
  }

  // Apply real moderation action on the target entity when selected
  if (resolutionAction === "content_unpublished") {
    if (report.targetType === "course") {
      await Course.findByIdAndUpdate(report.targetId, { $set: { status: "draft" } });
    } else if (report.targetType === "lesson") {
      await Lesson.findByIdAndUpdate(report.targetId, { $set: { isPublished: false } });
    } else if (report.targetType === "material") {
      await LearningMaterial.findByIdAndUpdate(report.targetId, { $set: { isPublished: false } });
    } else if (report.targetType === "quiz") {
      await Quiz.findByIdAndUpdate(report.targetId, { $set: { status: "draft" } });
    }
  } else if (resolutionAction === "content_archived") {
    if (report.targetType === "course") {
      await Course.findByIdAndUpdate(report.targetId, { $set: { status: "archived" } });
    } else if (report.targetType === "quiz") {
      await Quiz.findByIdAndUpdate(report.targetId, { $set: { status: "archived" } });
    } else if (report.targetType === "lesson") {
      await Lesson.findByIdAndUpdate(report.targetId, { $set: { isPublished: false } });
    } else if (report.targetType === "material") {
      await LearningMaterial.findByIdAndUpdate(report.targetId, { $set: { isPublished: false } });
    }
  } else if (resolutionAction === "user_suspended") {
    if (report.targetType === "user" && report.targetId.toString() !== adminId) {
      await User.findByIdAndUpdate(report.targetId, {
        $set: { accountStatus: "suspended", refreshTokenHash: null },
      });
    } else if (ownerId && ownerId.toString() !== adminId) {
      await User.findByIdAndUpdate(ownerId, {
        $set: { accountStatus: "suspended", refreshTokenHash: null },
      });
    }
  } else if (status === "dismissed") {
    actionExecuted = "dismissed";
  }

  report.status = status;
  report.resolutionAction = actionExecuted;
  report.resolutionNote = note || "";
  report.reviewedBy = adminId;
  report.reviewedAt = new Date();
  report.history.push({
    action: `Status changed to ${status.replace("_", " ")}`,
    status,
    resolutionAction: actionExecuted,
    note: note || "",
    performedBy: adminId,
    performedAt: new Date(),
  });

  await report.save();

  // Notify reporter of resolution/dismissal
  if (["resolved", "dismissed"].includes(status)) {
    try {
      await createNotification({
        recipient: report.reportedBy,
        sender: adminId,
        title: `Report ${status === "resolved" ? "Resolved" : "Dismissed"}`,
        message: `Your report on "${report.targetTitle || report.targetType}" has been ${status}.${note ? ` Note: ${note}` : ""}`,
        type: "system",
        relatedId: report._id,
        relatedModel: "Report",
      });

      if (resolutionAction === "user_warned" && ownerId && ownerId.toString() !== report.reportedBy.toString()) {
        await createNotification({
          recipient: ownerId,
          sender: adminId,
          title: "Content Moderation Notice",
          message: `An administrator reviewed reported content ("${report.targetTitle || report.targetType}").${note ? ` ${note}` : ""}`,
          type: "system",
          relatedId: report._id,
          relatedModel: "Report",
        });
      }
    } catch (error) {
      console.error("Report notification error:", error.message);
    }
  }

  return Report.findById(report._id)
    .populate("reportedBy", "name email role")
    .populate("reviewedBy", "name email")
    .populate("history.performedBy", "name email role")
    .lean();
};
