
import mongoose from "mongoose";

const enrollmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    status: {
      type: String,
      enum: ["active", "completed", "cancelled"],
      default: "active",
      required: true,
    },

    enrolledAt: {
      type: Date,
      default: Date.now,
    },

    completedAt: {
      type: Date,
      default: null,
    },
    certificate: {
      type: new mongoose.Schema({
        certificateId: { type: String, required: true },
        studentName: { type: String, required: true },
        courseTitle: { type: String, required: true },
        issuedAt: { type: Date, required: true },
        status: { type: String, enum: ["issued", "revoked"], required: true },
      }, { _id: false }),
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Maintain completion timestamp consistency
enrollmentSchema.pre("validate", function () {
  if (this.status === "completed" && !this.completedAt) {
    this.completedAt = new Date();
  }

  if (this.status !== "completed") {
    this.completedAt = null;
  }
});

// A student can have only one enrollment per course
enrollmentSchema.index(
  { student: 1, course: 1 },
  { unique: true }
);

enrollmentSchema.index({ "certificate.certificateId": 1 }, { unique: true, sparse: true });

// Find students enrolled in a particular course
enrollmentSchema.index({
  course: 1,
  status: 1,
});

// Find a student's active or completed enrollments
enrollmentSchema.index({
  student: 1,
  status: 1,
});

const Enrollment = mongoose.model(
  "Enrollment",
  enrollmentSchema
);

export default Enrollment;
