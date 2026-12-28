
import express from "express";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

import {
  getGamificationProfileController,
  getRewardHistoryController,
  getGlobalLeaderboardController,
  getCourseLeaderboardController,
} from "../controllers/gamification.controller.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Gamification
 *   description: Student XP, points, levels, rewards and leaderboards
 */

// All gamification routes require student authentication.
router.use(protect, authorize("student"));

/**
 * @swagger
 * /api/gamification/profile:
 *   get:
 *     summary: Get student gamification profile
 *     tags: [Gamification]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Gamification profile retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Student access required
 */
router.get(
  "/profile",
  getGamificationProfileController
);

/**
 * @swagger
 * /api/gamification/rewards:
 *   get:
 *     summary: Get student reward history
 *     tags: [Gamification]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *     responses:
 *       200:
 *         description: Reward history retrieved successfully
 *       400:
 *         description: Invalid pagination values
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Student access required
 */
router.get(
  "/rewards",
  getRewardHistoryController
);

/**
 * @swagger
 * /api/gamification/leaderboard:
 *   get:
 *     summary: Get global student leaderboard
 *     tags: [Gamification]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *     responses:
 *       200:
 *         description: Global leaderboard retrieved successfully
 *       400:
 *         description: Invalid pagination values
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Student access required
 */
router.get(
  "/leaderboard",
  getGlobalLeaderboardController
);

/**
 * @swagger
 * /api/gamification/courses/{courseId}/leaderboard:
 *   get:
 *     summary: Get course-wise student leaderboard
 *     tags: [Gamification]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *     responses:
 *       200:
 *         description: Course leaderboard retrieved successfully
 *       400:
 *         description: Invalid course ID or pagination values
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Student access required
 */
router.get(
  "/courses/:courseId/leaderboard",
  getCourseLeaderboardController
);

export default router;
