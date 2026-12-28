import mongoose from "mongoose";

const studyPlanSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
  startDate: { type: Date, required: true },
  targetDate: { type: Date, required: true },
  dailyGoalMinutes: { type: Number, required: true, min: 1, max: 1440 },
  weeklyGoalMinutes: { type: Number, required: true, min: 1, max: 10080 },
  timeZone: { type: String, required: true, default: "UTC", maxlength: 100 },
  status: { type: String, enum: ["active", "completed", "paused", "archived"], default: "active", required: true },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

studyPlanSchema.pre("validate", function () {
  if (this.startDate && this.targetDate && this.targetDate < this.startDate) {
    this.invalidate("targetDate", "Target date must be on or after the start date.");
  }
  if (this.status === "completed" && !this.completedAt) this.completedAt = new Date();
  if (this.status !== "completed") this.completedAt = null;
});

studyPlanSchema.index({ student: 1, status: 1, targetDate: 1 });

export default mongoose.model("StudyPlan", studyPlanSchema);
