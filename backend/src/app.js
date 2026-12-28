
import express from "express";
import cors from "cors";
import helmet from "helmet";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import quizRoutes from "./routes/quiz.routes.js";
import studentQuizRoutes from "./routes/studentQuiz.routes.js";
import courseRoutes from "./routes/course.routes.js";
import moduleRoutes from "./routes/module.routes.js";
import lessonRoutes from "./routes/lesson.routes.js";
import materialRoutes from "./routes/material.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import announcementRoutes from "./routes/announcement.routes.js";
import enrollmentRoutes from "./routes/enrollment.routes.js";
import progressRoutes from "./routes/progress.routes.js";
import instructorAnalyticsRoutes from "./routes/instructorAnalytics.routes.js";
import adminAnalyticsRoutes from "./routes/adminAnalytics.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import reportRoutes from "./routes/report.routes.js";
import searchRoutes from "./routes/search.routes.js";
import studyPlannerRoutes from "./routes/studyPlanner.routes.js";
import gamificationRoutes from "./routes/gamification.routes.js";
import achievementRoutes from "./routes/achievement.routes.js";

import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";

import {
  apiLimiter,
  authLimiter,
} from "./middleware/rateLimit.middleware.js";

import {
  notFoundHandler,
  errorHandler,
} from "./middleware/error.middleware.js";

const app = express();

// ==========================================
// GENERAL CONFIGURATION
// ==========================================

app.disable("x-powered-by");

// ==========================================
// SECURITY MIDDLEWARE
// ==========================================

app.use(helmet());

// ==========================================
// CORS CONFIGURATION
// ==========================================

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

// ==========================================
// BODY PARSING
// ==========================================

app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "LearnSphere API is running",
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// RATE LIMITING
// ==========================================

app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);

// ==========================================
// SWAGGER API DOCUMENTATION
// ==========================================

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    swaggerOptions: {
      supportedSubmitMethods:
        process.env.NODE_ENV === "production"
          ? []
          : ["get", "post", "put", "patch", "delete"],
    },
  })
);

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

app.use("/api/users", userRoutes);

app.use("/api/quizzes", quizRoutes);

app.use("/api/student/quizzes", studentQuizRoutes);

app.use("/api/courses", courseRoutes);

app.use("/api/modules", moduleRoutes);

app.use("/api/lessons", lessonRoutes);

app.use("/api/materials", materialRoutes);

app.use("/api/ai", aiRoutes);

app.use("/api/notifications", notificationRoutes);

app.use("/api/announcements", announcementRoutes);

app.use("/api/enrollments", enrollmentRoutes);

app.use("/api/progress", progressRoutes);

app.use("/api/instructor/analytics", instructorAnalyticsRoutes);
app.use("/api/admin/analytics", adminAnalyticsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/study-planner", studyPlannerRoutes);

// Gamification routes
app.use("/api/gamification", gamificationRoutes);

// Achievement routes
app.use("/api/achievements", achievementRoutes);

// ==========================================
// 404 HANDLER
// ==========================================

app.use(notFoundHandler);

// ==========================================
// CENTRALIZED ERROR HANDLER
// ==========================================

app.use(errorHandler);

export default app;
