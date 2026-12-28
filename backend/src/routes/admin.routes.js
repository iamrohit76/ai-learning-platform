import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";
import {
  getAdminQuizzesController,
  getAdminQuizDetailController,
  getAdminAIDraftsController,
  getAdminAIDraftByIdController,
  reviewAdminAIDraftController,
  getAdminSystemInfoController,
} from "../controllers/admin.controller.js";

const router = express.Router();

// All routes in this router strictly require authenticated admin role
router.use(protect, authorize("admin"));

router.get("/quizzes", getAdminQuizzesController);
router.get("/quizzes/:id", getAdminQuizDetailController);

router.get("/ai-content", getAdminAIDraftsController);
router.get("/ai-content/:id", getAdminAIDraftByIdController);
router.patch("/ai-content/:id/review", reviewAdminAIDraftController);

router.get("/system-info", getAdminSystemInfoController);

export default router;
