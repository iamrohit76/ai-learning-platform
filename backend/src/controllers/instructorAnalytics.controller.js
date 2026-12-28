import {
  getInstructorCourseAnalytics,
  getInstructorCourseStudents,
  getInstructorStudentProgress,
  getInstructorOverview,
} from "../services/instructorAnalytics.service.js";

export const getInstructorOverviewController = async (req, res, next) => {
  try {
    const data = await getInstructorOverview(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

export const getInstructorCourseAnalyticsController = async (req, res, next) => {
  try {
    const data = await getInstructorCourseAnalytics(req.params.courseId, req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

export const getInstructorCourseStudentsController = async (req, res, next) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);
    const status = req.query.status ? String(req.query.status) : "";
    const search = String(req.query.search ?? "").trim();
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
      return res.status(400).json({ success: false, message: "Invalid pagination values." });
    }
    if (status && !["active", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid enrollment status." });
    }
    if (search.length > 100) {
      return res.status(400).json({ success: false, message: "Search text cannot exceed 100 characters." });
    }
    const data = await getInstructorCourseStudents({
      courseId: req.params.courseId,
      instructorId: req.user.id,
      page,
      limit,
      status,
      search,
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

export const getInstructorStudentProgressController = async (
  req,
  res,
  next
) => {
  try {
    const data = await getInstructorStudentProgress({
      courseId: req.params.courseId,
      instructorId: req.user.id,
      studentId: req.params.studentId,
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};
