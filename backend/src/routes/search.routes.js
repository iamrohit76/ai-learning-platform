import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";
import { searchController } from "../controllers/search.controller.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Search
 *   description: Role-scoped platform search
 */
/**
 * @swagger
 * /api/search:
 *   get:
 *     summary: Search or browse role-accessible learning resources
 *     tags: [Search]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         schema: { type: string, minLength: 2, maxLength: 100 }
 *         description: Optional; omit or leave empty to browse courses with filters.
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [course, module, lesson], default: course }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 50, default: 10 }
 *       - in: query
 *         name: category
 *         schema: { type: string, maxLength: 100 }
 *       - in: query
 *         name: difficulty
 *         schema: { type: string, enum: [beginner, intermediate, advanced] }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [draft, published, archived] }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, oldest, title], default: newest }
 *     responses:
 *       200: { description: Search results retrieved }
 *       400: { description: Invalid query, filter, sort or pagination }
 *       401: { description: Authentication required }
 *       403: { description: Resource scope is not permitted }
 */
router.get("/", protect, authorize("student", "instructor", "admin"), searchController);

export default router;
