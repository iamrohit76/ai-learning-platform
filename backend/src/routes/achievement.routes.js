
import express from "express";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

import {
  checkAchievementsController,
  getStudentAchievementsController,
  getStudentAchievementCatalogController,
} from "../controllers/achievement.controller.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Achievements
 *   description: Student achievement and milestone management
 */

// All achievement routes require student authentication.
router.use(protect, authorize("student"));

/**
 * @swagger
 * /api/achievements/check:
 *   post:
 *     summary: Check and unlock eligible achievements
 *     tags: [Achievements]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Achievement check completed successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Student access required
 *       500:
 *         description: Internal server error
 */
router.post(
  "/check",
  checkAchievementsController
);

router.get(
  "/catalog",
  getStudentAchievementCatalogController
);

/**
 * @swagger
 * /api/achievements/my:
 *   get:
 *     summary: Get student's unlocked achievements
 *     tags: [Achievements]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Student achievements retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Student access required
 *       500:
 *         description: Internal server error
 */
router.get(
  "/my",
  getStudentAchievementsController
);

export default router;
