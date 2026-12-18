
import express from "express";

import {
  createAnnouncementController,
  getInstructorAnnouncementsController,
  getStudentCourseAnnouncementsController,
  updateAnnouncementController,
  updateAnnouncementStatusController,
} from "../controllers/announcement.controller.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// All announcement routes require authentication
router.use(protect);

// Instructor and admin routes
router.post(
  "/",
  authorize("instructor", "admin"),
  createAnnouncementController
);

router.get(
  "/",
  authorize("instructor", "admin"),
  getInstructorAnnouncementsController
);

router.patch(
  "/:id",
  authorize("instructor", "admin"),
  updateAnnouncementController
);

router.patch(
  "/:id/status",
  authorize("instructor", "admin"),
  updateAnnouncementStatusController
);

// Student route: view announcements for an enrolled course
router.get(
  "/course/:courseId",
  authorize("student"),
  getStudentCourseAnnouncementsController
);

export default router;
