import {
  createReport,
  getAdminReports,
  getAdminReportById,
  moderateReport,
} from "../services/report.service.js";
import {
  createReportSchema,
  reportListSchema,
  moderateReportSchema,
} from "../validators/report.validator.js";

export const createReportController = async (req, res, next) => {
  try {
    const validation = createReportSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues,
      });
    }

    const report = await createReport(validation.data, req.user.id);
    return res.status(201).json({
      success: true,
      message: "Report submitted successfully.",
      data: { report },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminReportsController = async (req, res, next) => {
  try {
    const validation = reportListSchema.safeParse(req.query);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid report filters.",
        errors: validation.error.issues,
      });
    }

    const result = await getAdminReports(validation.data);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const getAdminReportByIdController = async (req, res, next) => {
  try {
    const result = await getAdminReportById(req.params.id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const moderateReportController = async (req, res, next) => {
  try {
    const validation = moderateReportSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid moderation update.",
        errors: validation.error.issues,
      });
    }

    const report = await moderateReport(
      req.params.id,
      req.user.id,
      validation.data
    );
    return res.status(200).json({
      success: true,
      message: "Report updated successfully.",
      data: { report },
    });
  } catch (error) {
    return next(error);
  }
};
