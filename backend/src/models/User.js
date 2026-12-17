
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: 2,
            maxlength: 100,
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },

        password: {
            type: String,
            required: [true, "Password is required"],
            select: false,
        },

        role: {
            type: String,
            enum: ["admin", "instructor", "student"],
            default: "student",
            required: true,
        },

        isEmailVerified: {
            type: Boolean,
            default: false,
        },

        emailVerificationToken: {
            type: String,
            default: null,
            select: false,
        },

        emailVerificationExpires: {
            type: Date,
            default: null,
            select: false,
        },

        accountStatus: {
            type: String,
            enum: ["active", "inactive", "suspended"],
            default: "active",
        },

        profile: {
            avatar: {
                type: String,
                default: "",
            },

            bio: {
                type: String,
                default: "",
                maxlength: 500,
            },

            phone: {
                type: String,
                default: "",
            },
        },

        refreshTokenHash: {
            type: String,
            default: null,
            select: false,
        },

        passwordResetToken: {
            type: String,
            default: null,
            select: false,
        },

        passwordResetExpires: {
            type: Date,
            default: null,
            select: false,
        },

    },
    {
        timestamps: true,
    }
);

const User = mongoose.model("User", userSchema);

export default User;
