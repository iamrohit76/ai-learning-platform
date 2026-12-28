
import express from "express";
import { publicCatalog, publicOverview } from "../controllers/publicCatalog.controller.js";

import {
  createCourseController,
  getCoursesController,
  getCourseByIdController,
  getPublishedCourseCurriculumController,
  updateCourseController,
  deleteCourseController,
  getAdminCourseOverviewController,
  reviewCourseController,
  uploadCourseThumbnailController,
} from "../controllers/course.controller.js";
import { uploadImage, validateUploadedImage } from "../middleware/upload.middleware.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Courses
 *   description: Course creation and management
 */

// Public discovery only exposes published metadata and aggregate counts.
router.get("/public/catalog", publicCatalog);
router.get("/public/overview", publicOverview);

// All other course routes require authentication.
router.use(protect);

/**
 * @swagger
 * /api/courses:
 *   get:
 *     summary: Get available courses
 *     tags: [Courses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 50
 *         description: Number of courses per page
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter courses by category
 *       - in: query
 *         name: difficulty
 *         schema:
 *           type: string
 *           enum: [beginner, intermediate, advanced]
 *         description: Filter courses by difficulty
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, published, archived]
 *         description: Filter courses by status (instructor/admin)
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           maxLength: 100
 *         description: Admin-only case-insensitive course title search
 *       - in: query
 *         name: instructor
 *         schema:
 *           type: string
 *         description: Admin-only instructor user ID filter
 *     responses:
 *       200:
 *         description: Courses retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get("/", getCoursesController);
router.get("/:id/overview", authorize("instructor", "admin"), getAdminCourseOverviewController);

/**
 * @swagger
 * /api/courses/{id}:
 *   get:
 *     summary: Get course details
 *     tags: [Courses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Course ID
 *     responses:
 *       200:
 *         description: Course retrieved successfully
 *       400:
 *         description: Invalid course ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Course not found
 */
router.get("/:id/admin-overview", authorize("admin"), getAdminCourseOverviewController);
router.patch("/:id/review", authorize("admin"), reviewCourseController);
router.get("/:id/curriculum", authorize("student"), getPublishedCourseCurriculumController);
router.post(
  "/:id/thumbnail",
  authorize("instructor", "admin"),
  uploadImage.single("image"),
  validateUploadedImage,
  uploadCourseThumbnailController
);
router.get("/:id", getCourseByIdController);

/**
 * @swagger
 * /api/courses:
 *   post:
 *     summary: Create a course
 *     tags: [Courses]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *               - category
 *             properties:
 *               title:
 *                 type: string
 *                 example: Complete Java Programming
 *               description:
 *                 type: string
 *                 example: Learn Java from beginner to advanced.
 *               category:
 *                 type: string
 *                 example: Programming
 *               difficulty:
 *                 type: string
 *                 enum: [beginner, intermediate, advanced]
 *                 default: beginner
 *               duration:
 *                 type: integer
 *                 example: 30
 *               thumbnail:
 *                 type: string
 *                 example: https://example.com/course.png
 *     responses:
 *       201:
 *         description: Course created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Instructor or admin access required
 */
router.post(
  "/",
  authorize("instructor", "admin"),
  createCourseController
);

/**
 * @swagger
 * /api/courses/{id}:
 *   patch:
 *     summary: Update a course
 *     tags: [Courses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Course ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               category:
 *                 type: string
 *               difficulty:
 *                 type: string
 *                 enum: [beginner, intermediate, advanced]
 *               duration:
 *                 type: integer
 *               thumbnail:
 *                 type: string
 *     responses:
 *       200:
 *         description: Course updated successfully
 *       400:
 *         description: Invalid course data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not authorized to update this course
 *       404:
 *         description: Course not found
 */
router.patch(
  "/:id",
  authorize("instructor", "admin"),
  updateCourseController
);

/**
 * @swagger
 * /api/courses/{id}:
 *   delete:
 *     summary: Delete a course
 *     tags: [Courses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Course ID
 *     responses:
 *       200:
 *         description: Course deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not authorized to delete this course
 *       404:
 *         description: Course not found
 *       409:
 *         description: Course has dependent content or student records
 */
router.delete(
  "/:id",
  authorize("instructor", "admin"),
  deleteCourseController
);

export default router;
