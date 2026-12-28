
import express from "express";

import {
  getProfile,
  updateProfile,
  changePassword,
  uploadProfileAvatarController,
  getAdminUsersController,
  getAdminUserByIdController,
  getAdminUserOverviewController,
  updateAdminUserRoleController,
  updateAdminUserStatusController,
  deleteAdminStudentController,
} from "../controllers/user.controller.js";

import { protect, authorize } from "../middleware/auth.middleware.js";
import { uploadImage, validateUploadedImage } from "../middleware/upload.middleware.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User profile and account management
 */

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get logged-in user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/profile", protect, getProfile);

/**
 * @swagger
 * /api/users/profile:
 *   patch:
 *     summary: Update logged-in user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Rahul Kumar
 *               bio:
 *                 type: string
 *                 example: Computer Science Student
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               avatar:
 *                 type: string
 *                 example: https://example.com/avatar.png
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       400:
 *         description: Invalid profile data
 *       401:
 *         description: Unauthorized
 */
router.patch("/profile", protect, updateProfile);

/**
 * @swagger
 * /api/users/change-password:
 *   patch:
 *     summary: Change logged-in user password
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 example: NewStrongPass123
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       400:
 *         description: Invalid password data
 *       401:
 *         description: Unauthorized or incorrect current password
 */
router.patch("/change-password", protect, changePassword);

router.post(
  "/profile/avatar",
  protect,
  uploadImage.single("avatar"),
  validateUploadedImage,
  uploadProfileAvatarController
);

router.get(
  "/admin/users",
  protect,
  authorize("admin"),
  getAdminUsersController
);

router.get(
  "/admin/users/:id/overview",
  protect,
  authorize("admin"),
  getAdminUserOverviewController
);

router.get(
  "/admin/users/:id",
  protect,
  authorize("admin"),
  getAdminUserByIdController
);

router.patch(
  "/admin/users/:id/role",
  protect,
  authorize("admin"),
  updateAdminUserRoleController
);

router.patch(
  "/admin/users/:id/status",
  protect,
  authorize("admin"),
  updateAdminUserStatusController
);

router.delete(
  "/admin/users/:id",
  protect,
  authorize("admin"),
  deleteAdminStudentController
);

export default router;
