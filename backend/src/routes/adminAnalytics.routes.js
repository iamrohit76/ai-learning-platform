import express from "express";

import { protect, authorize } from "../middleware/auth.middleware.js";
import { getPlatformAnalyticsController } from "../controllers/adminAnalytics.controller.js";

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/overview", getPlatformAnalyticsController);

export default router;
