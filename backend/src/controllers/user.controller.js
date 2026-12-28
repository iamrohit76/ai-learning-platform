
import bcrypt from "bcrypt";
import User from "../models/User.js";

import {
  updateProfileSchema,
  changePasswordSchema,
  adminUserListSchema,
  adminUpdateRoleSchema,
  adminUpdateStatusSchema,
} from "../validators/user.validator.js";
import {
  getAdminUsers,
  getAdminUserById,
  getAdminUserOverview,
  updateAdminUserRole,
  updateAdminUserStatus,
  deleteAdminStudent,
} from "../services/adminUser.service.js";
import {
  uploadImageBufferToCloudinary,
} from "../services/cloudinaryImage.service.js";

// ==========================================
// GET LOGGED-IN USER PROFILE
// ==========================================

export const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).select(
      "-password -refreshTokenHash -passwordResetToken -passwordResetExpires -emailVerificationToken -emailVerificationExpires"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User profile fetched successfully.",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
          accountStatus: user.accountStatus,
          profile: user.profile,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
    });
  } catch (error) {
    console.error("Get profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch user profile.",
    });
  }
};

// ==========================================
// UPDATE LOGGED-IN USER PROFILE
// ==========================================

export const updateProfile = async (req, res) => {
  try {
    const validation = updateProfileSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const { name, bio, phone, avatar, studyTrack } = validation.data;
    if (studyTrack !== undefined) user.profile.studyTrack = studyTrack;

    if (name !== undefined) {
      user.name = name;
    }

    if (bio !== undefined) {
      user.profile.bio = bio;
    }

    if (phone !== undefined) {
      user.profile.phone = phone;
    }

    if (avatar !== undefined) {
      user.profile.avatar = avatar;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
          accountStatus: user.accountStatus,
          profile: user.profile,
          updatedAt: user.updatedAt,
        },
      },
    });
  } catch (error) {
    console.error("Update profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update profile.",
    });
  }
};

// ==========================================
// CHANGE USER PASSWORD
// ==========================================

export const changePassword = async (req, res) => {
  try {
    // Validate request
    const validation = changePasswordSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const { currentPassword, newPassword } = validation.data;

    // Find user and include hidden password field
    const user = await User.findById(req.user.id)
      .select("+password +refreshTokenHash");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password and invalidate refresh token
    user.password = hashedPassword;
    user.refreshTokenHash = null;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully. Please log in again.",
    });
  } catch (error) {
    console.error("Change password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to change password.",
    });
  }
};

export const getAdminUsersController = async (req, res, next) => {
  try {
    const validation = adminUserListSchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid user filters.",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const result = await getAdminUsers(validation.data);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminUserByIdController = async (req, res, next) => {
  try {
    const user = await getAdminUserById(req.params.id);

    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminUserOverviewController = async (req, res, next) => {
  try {
    const overview = await getAdminUserOverview(req.params.id);

    return res.status(200).json({
      success: true,
      data: overview,
    });
  } catch (error) {
    return next(error);
  }
};

export const uploadProfileAvatarController = async (req, res, next) => {
  try {
    const uploaded = await uploadImageBufferToCloudinary(
      req.file,
      "ai-learning-platform/avatars"
    );

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    user.profile.avatar = uploaded.secure_url;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile image updated successfully.",
      data: {
        avatar: user.profile.avatar,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
          accountStatus: user.accountStatus,
          profile: user.profile,
          updatedAt: user.updatedAt,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminUserRoleController = async (req, res, next) => {
  try {
    const validation = adminUpdateRoleSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid role.",
        errors: validation.error.issues,
      });
    }

    const user = await updateAdminUserRole(
      req.params.id,
      req.user.id,
      validation.data.role
    );

    return res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminUserStatusController = async (req, res, next) => {
  try {
    const validation = adminUpdateStatusSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid account status.",
        errors: validation.error.issues,
      });
    }

    const user = await updateAdminUserStatus(
      req.params.id,
      req.user.id,
      validation.data.accountStatus
    );

    return res.status(200).json({
      success: true,
      message: "User account status updated successfully.",
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteAdminStudentController = async (req, res, next) => {
  try {
    await deleteAdminStudent(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Student account and learning records deleted successfully.",
    });
  } catch (error) {
    return next(error);
  }
};
