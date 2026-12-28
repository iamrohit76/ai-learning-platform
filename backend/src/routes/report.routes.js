import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";
import {
  createReportController,
  getAdminReportsController,
  getAdminReportByIdController,
  moderateReportController,
} from "../controllers/report.controller.js";

const router = express.Router();

router.use(protect);

router.post("/", createReportController);
router.get("/", authorize("admin"), getAdminReportsController);
router.get("/:id", authorize("admin"), getAdminReportByIdController);
router.patch("/:id/moderate", authorize("admin"), moderateReportController);

export default router;
