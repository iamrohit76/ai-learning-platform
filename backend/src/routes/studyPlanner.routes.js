import express from "express";
import { authorize, protect } from "../middleware/auth.middleware.js";
import {
  completeStudySessionController,
  createStudyPlanController,
  createStudyTaskController,
  deleteStudyTaskController,
  getStudyPlanController,
  listStudyPlansController,
  listStudySessionsController,
  listStudyTasksController,
  startStudySessionController,
  studyPlannerAnalyticsController,
  updateStudyPlanController,
  updateStudyTaskController,
} from "../controllers/studyPlanner.controller.js";

const router = express.Router();
router.use(protect, authorize("student"));

router.get("/analytics", studyPlannerAnalyticsController);
router.get("/plans", listStudyPlansController);
router.post("/plans", createStudyPlanController);
router.get("/plans/:planId", getStudyPlanController);
router.patch("/plans/:planId", updateStudyPlanController);
router.post("/plans/:planId/tasks", createStudyTaskController);
router.get("/tasks", listStudyTasksController);
router.patch("/tasks/:taskId", updateStudyTaskController);
router.delete("/tasks/:taskId", deleteStudyTaskController);
router.get("/sessions", listStudySessionsController);
router.post("/sessions", startStudySessionController);
router.post("/sessions/:sessionId/complete", completeStudySessionController);

export default router;
