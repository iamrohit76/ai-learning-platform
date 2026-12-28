import mongoose from "mongoose";
import AIQuestionDraft from "../models/AIQuestionDraft.js";
import Course from "../models/Course.js";
import LearningMaterial from "../models/LearningMaterial.js";
import { generateQuizQuestions } from "./ai.service.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const generateAndSaveAIDraft = async ({
  instructorId,
  role,
  courseId,
  materialId,
  topic,
  difficulty,
  numberOfQuestions,
}) => {
  if (!courseId && !materialId) {
    throw createError("Select a course.", 400);
  }

  const material = materialId ? await LearningMaterial.findById(materialId).lean() : null;
  if (materialId && !material) {
    throw createError("Learning material not found.", 404);
  }
  if (material && courseId && String(material.course) !== courseId) {
    throw createError("Select a material from the selected course.", 400);
  }

  const course = await Course.findById(material?.course ?? courseId).lean();
  if (!course) {
    throw createError("Course not found.", 404);
  }

  if (role !== "admin" && course.instructor.toString() !== instructorId.toString()) {
    throw createError("You are not authorized to generate questions for this course.", 403);
  }

  if (material && !material.extractedText?.trim()) {
    throw createError(
      "This file has no readable text. Select Topic only or choose another file.",
      400
    );
  }

  const generated = await generateQuizQuestions({
    topic,
    difficulty,
    numberOfQuestions,
    content: material?.extractedText.slice(0, 28000) ?? "",
  });

  const draft = await AIQuestionDraft.create({
    instructor: course.instructor,
    material: material?._id ?? null,
    course: course._id,
    topic: topic.trim(),
    difficulty,
    questions: generated.map((q) => ({
      questionText: q.questionText,
      questionType: "mcq",
      options: q.options,
      correctOptionIndex: q.correctOptionIndex,
      marks: q.marks || 1,
      explanation: q.explanation || "",
      status: "draft",
    })),
    adminReview: {
      status: "pending_instructor",
      history: [],
    },
  });

  return AIQuestionDraft.findById(draft._id)
    .populate("course", "title category")
    .populate("material", "title fileName fileType")
    .lean();
};

export const getInstructorAIDrafts = async ({
  userId,
  role,
  page = 1,
  limit = 15,
}) => {
  const filter = role === "admin" ? {} : { instructor: userId };
  const skip = (page - 1) * limit;

  const [drafts, total] = await Promise.all([
    AIQuestionDraft.find(filter)
      .populate("course", "title category")
      .populate("material", "title fileName fileType")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AIQuestionDraft.countDocuments(filter),
  ]);

  return {
    drafts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getInstructorAIDraftById = async ({ draftId, userId, role }) => {
  if (!mongoose.isValidObjectId(draftId)) {
    throw createError("Invalid draft ID.", 400);
  }

  const filter = role === "admin" ? { _id: draftId } : { _id: draftId, instructor: userId };
  const draft = await AIQuestionDraft.findOne(filter)
    .populate("course", "title category")
    .populate("material", "title fileName fileType")
    .lean();

  if (!draft) {
    throw createError("AI question draft not found.", 404);
  }

  return draft;
};

export const updateInstructorAIDraft = async ({
  draftId,
  userId,
  role,
  questions,
}) => {
  if (!mongoose.isValidObjectId(draftId)) {
    throw createError("Invalid draft ID.", 400);
  }

  const filter = role === "admin" ? { _id: draftId } : { _id: draftId, instructor: userId };
  const draft = await AIQuestionDraft.findOne(filter);
  if (!draft) {
    throw createError("AI question draft not found.", 404);
  }

  draft.questions = questions.map((q) => ({
    ...(q._id && mongoose.isValidObjectId(q._id) ? { _id: q._id } : {}),
    questionText: q.questionText,
    questionType: "mcq",
    options: q.options,
    correctOptionIndex: q.correctOptionIndex,
    marks: q.marks,
    explanation: q.explanation || "",
    status: q.status,
  }));

  const approvedCount = draft.questions.filter((q) => q.status === "approved").length;
  if (!draft.adminReview) {
    draft.adminReview = { status: "pending_instructor", history: [] };
  }
  if (approvedCount > 0 && draft.adminReview.status === "pending_instructor") {
    draft.adminReview.status = "pending_admin";
  } else if (approvedCount === 0 && draft.adminReview.status === "pending_admin") {
    draft.adminReview.status = "pending_instructor";
  }

  await draft.save();

  return AIQuestionDraft.findById(draft._id)
    .populate("course", "title category")
    .populate("material", "title fileName fileType")
    .lean();
};

export const deleteInstructorAIDraft = async ({ draftId, userId, role }) => {
  if (!mongoose.isValidObjectId(draftId)) {
    throw createError("Invalid draft ID.", 400);
  }

  const filter = role === "admin" ? { _id: draftId } : { _id: draftId, instructor: userId };
  const deleted = await AIQuestionDraft.findOneAndDelete(filter).lean();
  if (!deleted) {
    throw createError("AI question draft not found.", 404);
  }

  return { deletedId: draftId };
};
