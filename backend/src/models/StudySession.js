import mongoose from "mongoose";

const studySessionSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: "StudyPlan", default: null },
  task: { type: mongoose.Schema.Types.ObjectId, ref: "StudyTask", default: null },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
  startedAt: { type: Date, required: true, default: Date.now },
  endedAt: { type: Date, default: null },
  durationSeconds: { type: Number, default: null, min: 0, max: 43200 },
  status: { type: String, enum: ["in_progress", "completed", "expired"], default: "in_progress", required: true },
}, { timestamps: true });

studySessionSchema.pre("validate", function () {
  if (this.status === "completed" && (!this.endedAt || !Number.isFinite(this.durationSeconds))) {
    this.invalidate("endedAt", "Completed sessions require an end time and validated duration.");
  }
  if (this.status === "in_progress" && (this.endedAt || this.durationSeconds !== null)) {
    this.invalidate("endedAt", "Active sessions cannot have completion data.");
  }
  if (this.endedAt && this.startedAt && this.endedAt < this.startedAt) {
    this.invalidate("endedAt", "Session end time cannot precede its start time.");
  }
});

studySessionSchema.index({ student: 1, startedAt: -1 });
studySessionSchema.index({ student: 1, status: 1 }, { unique: true, partialFilterExpression: { status: "in_progress" } });

export default mongoose.model("StudySession", studySessionSchema);
