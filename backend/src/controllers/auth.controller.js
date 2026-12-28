
import {
  loginUser,
  registerUser,
  verifyUserEmail,
  refreshUserToken,
  logoutUser,
  forgotPasswordUser,
  resetPasswordUser,
} from "../services/auth.service.js";

import {
  registerSchema,
  verifyEmailSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/auth.validator.js";

// REGISTER

export const register = async (req, res, next) => {
  try {
    const validation = registerSchema.safeParse(req.body);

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

    const { user, verificationSent } = await registerUser(validation.data);

    const response = {
      success: true,
      message: verificationSent
        ? "Registration successful. Please verify your email."
        : "Account created. Email delivery failed. Sign in to retry verification.",
      data: {
        verificationSent,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
        },
      },
    };

    return res.status(201).json(response);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    return next(error);
  }
};

// VERIFY EMAIL

export const verifyEmail = async (req, res) => {
  try {
    const validation = verifyEmailSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification request",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const user = await verifyUserEmail(validation.data.token);

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
      data: { user },
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode === 400
          ? error.message
          : "Email verification failed",
    });
  }
};

// LOGIN

export const login = async (req, res) => {
  try {
    const validation = loginSchema.safeParse(req.body);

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

    const result = await loginUser(validation.data);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode < 500 ? error.message : "Login failed",
    });
  }
};

// REFRESH TOKEN

export const refreshToken = async (req, res) => {
  try {
    const validation = refreshTokenSchema.safeParse(req.body);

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

    const tokens = await refreshUserToken(validation.data.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Tokens refreshed successfully",
      data: tokens,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode < 500 ? error.message : "Token refresh failed",
    });
  }
};

// LOGOUT

export const logout = async (req, res) => {
  try {
    const validation = refreshTokenSchema.safeParse(req.body);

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

    await logoutUser(validation.data.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode < 500 ? error.message : "Logout failed",
    });
  }
};

// FORGOT PASSWORD

export const forgotPassword = async (req, res) => {
  try {
    const validation = forgotPasswordSchema.safeParse(req.body);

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

    await forgotPasswordUser(validation.data.email);

    return res.status(200).json({
      success: true,
      message:
        "If an account exists with this email, password reset instructions will be sent.",
    });
  } catch {
    console.error("Password recovery request failed.");

    return res.status(500).json({
      success: false,
      message: "Unable to send password reset instructions. Please try again later.",
    });
  }
};

// RESET PASSWORD

export const resetPassword = async (req, res) => {
  try {
    const validation = resetPasswordSchema.safeParse(req.body);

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

    const user = await resetPasswordUser(validation.data);

    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please log in again.",
      data: { user },
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode < 500 ? error.message : "Password reset failed",
    });
  }
};
