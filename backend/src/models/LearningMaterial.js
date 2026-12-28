
import mongoose from "mongoose";

const learningMaterialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Material title is required"],
      trim: true,
      minlength: 2,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true,
    },

    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
      default: null,
    },

    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      default: null,
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    fileUrl: {
      type: String,
      default: "",
    },

    publicId: {
      type: String,
      required: true,
    },

    deliveryType: {
      type: String,
      enum: ["upload", "authenticated"],
      default: "authenticated",
    },

    fileName: {
      type: String,
      required: true,
    },

    fileType: {
      type: String,
      enum: ["pdf", "docx", "txt"],
      required: true,
    },

    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },

    // Extracted text for AI-powered learning features
    extractedText: {
      type: String,
      default: "",
    },

    isPublished: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

learningMaterialSchema.index({ course: 1, createdAt: -1 });
learningMaterialSchema.index({ module: 1 });
learningMaterialSchema.index({ lesson: 1 });

const LearningMaterial = mongoose.model(
  "LearningMaterial",
  learningMaterialSchema
);

export default LearningMaterial;
