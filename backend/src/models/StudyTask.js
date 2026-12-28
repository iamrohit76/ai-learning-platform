import mongoose from "mongoose";

const studyTaskSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: "StudyPlan", required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
  lesson: { type: mongoose.Schema.Types.ObjectId, ref: "Lesson", default: null },
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  scheduledAt: { type: Date, required: true },
  estimatedDurationMinutes: { type: Number, required: true, min: 1, max: 1440 },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium", required: true },
  status: { type: String, enum: ["pending", "in_progress", "completed", "cancelled"], default: "pending", required: true },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

studyTaskSchema.pre("validate", function () {
  if (this.status === "completed" && !this.completedAt) this.completedAt = new Date();
  if (this.status !== "completed") this.completedAt = null;
});

studyTaskSchema.index({ student: 1, scheduledAt: 1, status: 1 });
studyTaskSchema.index({ plan: 1, scheduledAt: 1 });

export default mongoose.model("StudyTask", studyTaskSchema);
