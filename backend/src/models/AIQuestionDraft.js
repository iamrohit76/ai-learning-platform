import mongoose from "mongoose";

const draftQuestionSchema = new mongoose.Schema({
  questionText: { type: String, required: true, trim: true, maxlength: 2000 },
  questionType: { type: String, enum: ["mcq"], default: "mcq" },
  options: [{ text: { type: String, required: true, trim: true } }],
  correctOptionIndex: { type: Number, required: true, min: 0, max: 3 },
  marks: { type: Number, required: true, min: 1 },
  explanation: { type: String, default: "", maxlength: 1000 },
  status: { type: String, enum: ["draft", "approved", "discarded"], default: "draft" },
}, { timestamps: true });

const adminReviewHistorySchema = new mongoose.Schema({
  action: { type: String, enum: ["approved", "rejected", "flagged"], required: true },
  note: { type: String, trim: true, maxlength: 1000, default: "" },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  reviewedAt: { type: Date, default: Date.now },
}, { _id: false });

const aiQuestionDraftSchema = new mongoose.Schema({
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  material: { type: mongoose.Schema.Types.ObjectId, ref: "LearningMaterial", default: null },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  topic: { type: String, required: true, trim: true, maxlength: 100 },
  difficulty: { type: String, enum: ["easy", "medium", "hard"], required: true },
  questions: { type: [draftQuestionSchema], validate: (items) => items.length > 0 },
  adminReview: {
    status: {
      type: String,
      enum: ["pending_instructor", "pending_admin", "approved", "rejected"],
      default: "pending_instructor",
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    note: { type: String, trim: true, maxlength: 1000, default: "" },
    history: { type: [adminReviewHistorySchema], default: [] },
  },
}, { timestamps: true });

aiQuestionDraftSchema.index({ "adminReview.status": 1, createdAt: -1 });

export default mongoose.model("AIQuestionDraft", aiQuestionDraftSchema);
