
import mongoose from "mongoose";

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
      minlength: [3, "Course title must contain at least 3 characters"],
      maxlength: [150, "Course title cannot exceed 150 characters"],
    },

    description: {
      type: String,
      required: [true, "Course description is required"],
      trim: true,
      minlength: [10, "Course description must contain at least 10 characters"],
      maxlength: [3000, "Course description cannot exceed 3000 characters"],
    },

    shortDescription: {
      type: String,
      trim: true,
      maxlength: [300, "Short description cannot exceed 300 characters"],
      default: "",
    },

    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Course instructor is required"],
    },

    seedKey: {
      type: String,
      trim: true,
      select: false,
    },

    thumbnail: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: (value) => {
          if (!value) return true;

          try {
            const url = new URL(value);
            return url.protocol === "http:" || url.protocol === "https:";
          } catch {
            return false;
          }
        },
        message: "Thumbnail must be a valid HTTP or HTTPS URL",
      },
    },

    thumbnailPublicId: {
      type: String,
      default: "",
      select: false,
    },

    learningObjectives: {
      type: [{ type: String, trim: true, minlength: 3, maxlength: 300 }],
      default: [],
      validate: {
        validator: (items) => items.length <= 20,
        message: "A course cannot have more than 20 learning objectives.",
      },
    },

    prerequisites: {
      type: [{ type: String, trim: true, minlength: 3, maxlength: 300 }],
      default: [],
      validate: {
        validator: (items) => items.length <= 20,
        message: "A course cannot have more than 20 prerequisites.",
      },
    },

    category: {
      type: String,
      required: [true, "Course category is required"],
      trim: true,
      minlength: [2, "Category must contain at least 2 characters"],
      maxlength: [100, "Category cannot exceed 100 characters"],
    },

    difficulty: {
      type: String,
      enum: {
        values: ["beginner", "intermediate", "advanced"],
        message: "Invalid course difficulty",
      },
      default: "beginner",
      required: true,
    },

    duration: {
      type: Number,
      default: 0,
      min: [0, "Duration cannot be negative"],
      validate: {
        validator: Number.isFinite,
        message: "Duration must be a valid number",
      },
    },

    status: {
      type: String,
      enum: {
        values: ["draft", "pending", "published", "rejected", "archived"],
        message: "Invalid course status",
      },
      default: "draft",
      required: true,
    },

    review: {
      submittedAt: { type: Date, default: null },
      reviewedAt: { type: Date, default: null },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      rejectionReason: { type: String, trim: true, maxlength: 1000, default: "" },
      history: {
        type: [
          {
            action: { type: String, enum: ["submitted", "approved", "rejected", "archived", "restored"], required: true },
            previousStatus: { type: String, default: "" },
            newStatus: { type: String, required: true },
            reason: { type: String, trim: true, maxlength: 1000, default: "" },
            reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
            reviewedAt: { type: Date, default: Date.now },
          },
        ],
        default: [],
      },
    },
  },
  {
    timestamps: true,
  }
);

// Validate required information before publishing
courseSchema.pre("validate", function () {
  if (this.status === "published") {
    if (!this.title || !this.description || !this.category) {
      this.invalidate(
        "status",
        "Course must have a title, description, and category before publishing."
      );
    }

    if (!Number.isFinite(this.duration) || this.duration <= 0) {
      this.invalidate(
        "duration",
        "Published courses must have a duration greater than zero."
      );
    }
  }
});

// Indexes
courseSchema.index({ status: 1, createdAt: -1 });
courseSchema.index({ instructor: 1, status: 1 });
courseSchema.index({ seedKey: 1 }, { unique: true, sparse: true });

const Course = mongoose.model("Course", courseSchema);

export default Course;
