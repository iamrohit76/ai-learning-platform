import mongoose from "mongoose";
import AIQuestionDraft from "../models/AIQuestionDraft.js";
import { createNotification } from "./notification.service.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const computeInstructorReviewState = (draft) => {
  const questions = draft.questions || [];
  const approvedCount = questions.filter((q) => q.status === "approved").length;
  const discardedCount = questions.filter((q) => q.status === "discarded").length;
  const draftCount = questions.filter((q) => q.status === "draft").length;
  const instructorCompleted = approvedCount > 0 || (questions.length > 0 && draftCount === 0);
  return {
    totalQuestions: questions.length,
    approvedCount,
    discardedCount,
    draftCount,
    instructorCompleted,
  };
};

export const getAdminAIDrafts = async ({
  page = 1,
  limit = 20,
  search = "",
  status,
  difficulty,
  courseId,
  instructorId,
} = {}) => {
  const filter = {};
  if (status) {
    if (status === "pending_instructor") {
      filter.$or = [
        { "adminReview.status": "pending_instructor" },
        { "adminReview.status": { $exists: false } },
      ];
    } else {
      filter["adminReview.status"] = status;
    }
  }
  if (difficulty) filter.difficulty = difficulty;
  if (courseId) {
    if (!mongoose.isValidObjectId(courseId)) throw createError("Invalid course ID.", 400);
    filter.course = new mongoose.Types.ObjectId(courseId);
  }
  if (instructorId) {
    if (!mongoose.isValidObjectId(instructorId)) throw createError("Invalid instructor ID.", 400);
    filter.instructor = new mongoose.Types.ObjectId(instructorId);
  }
  if (search) {
    filter.topic = new RegExp(escapeRegex(search), "i");
  }

  const skip = (page - 1) * limit;

  const [drafts, total, allSummary] = await Promise.all([
    AIQuestionDraft.find(filter)
      .populate("instructor", "name email")
      .populate("course", "title category status")
      .populate("material", "title fileName fileType")
      .populate("adminReview.reviewedBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AIQuestionDraft.countDocuments(filter),
    AIQuestionDraft.aggregate([
      {
        $group: {
          _id: { $ifNull: ["$adminReview.status", "pending_instructor"] },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const counts = Object.fromEntries(allSummary.map((r) => [r._id, r.count]));

  return {
    drafts: drafts.map((draft) => ({
      ...draft,
      adminReview: draft.adminReview || {
        status: "pending_instructor",
        reviewedBy: null,
        reviewedAt: null,
        note: "",
        history: [],
      },
      questionStats: computeInstructorReviewState(draft),
    })),
    summary: {
      total: Object.values(counts).reduce((sum, n) => sum + n, 0),
      pendingInstructor: counts.pending_instructor ?? 0,
      pendingAdmin: counts.pending_admin ?? 0,
      approved: counts.approved ?? 0,
      rejected: counts.rejected ?? 0,
    },
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getAdminAIDraftById = async (draftId) => {
  if (!mongoose.isValidObjectId(draftId)) {
    throw createError("Invalid AI draft ID.", 400);
  }

  const draft = await AIQuestionDraft.findById(draftId)
    .populate("instructor", "name email")
    .populate("course", "title category status")
    .populate("material", "title fileName fileType")
    .populate("adminReview.reviewedBy", "name email")
    .populate("adminReview.history.reviewedBy", "name email")
    .lean();

  if (!draft) {
    throw createError("AI question draft not found.", 404);
  }

  return {
    ...draft,
    adminReview: draft.adminReview || {
      status: "pending_instructor",
      reviewedBy: null,
      reviewedAt: null,
      note: "",
      history: [],
    },
    questionStats: computeInstructorReviewState(draft),
  };
};

export const reviewAIDraft = async (draftId, adminId, { action, note }) => {
  if (!mongoose.isValidObjectId(draftId)) {
    throw createError("Invalid AI draft ID.", 400);
  }

  const draft = await AIQuestionDraft.findById(draftId);
  if (!draft) {
    throw createError("AI question draft not found.", 404);
  }

  const questionStats = computeInstructorReviewState(draft);

  // Enforce strict rule: Admin must never bypass instructor approval requirements
  if (action === "approve" && questionStats.approvedCount === 0) {
    throw createError(
      "Cannot approve AI-generated content before the instructor reviews and approves at least one question.",
      400
    );
  }

  if (!draft.adminReview) {
    draft.adminReview = {
      status: "pending_instructor",
      reviewedBy: null,
      reviewedAt: null,
      note: "",
      history: [],
    };
  }

  const nextStatus = action === "approve" ? "approved" : "rejected";
  draft.adminReview.status = nextStatus;
  draft.adminReview.reviewedBy = adminId;
  draft.adminReview.reviewedAt = new Date();
  draft.adminReview.note = note || "";
  draft.adminReview.history.push({
    action: nextStatus,
    note: note || "",
    reviewedBy: adminId,
    reviewedAt: new Date(),
  });

  await draft.save();

  try {
    await createNotification({
      recipient: draft.instructor,
      sender: adminId,
      title: `AI Quiz Draft ${nextStatus === "approved" ? "Approved" : "Rejected"}`,
      message: `Your AI question draft on "${draft.topic}" was ${nextStatus} by an administrator.${note ? ` Note: ${note}` : ""}`,
      type: "system",
      relatedId: draft._id,
      relatedModel: "AIQuestionDraft",
    });
  } catch (error) {
    console.error("AI draft notification failed:", error.message);
  }

  return getAdminAIDraftById(draft._id.toString());
};
