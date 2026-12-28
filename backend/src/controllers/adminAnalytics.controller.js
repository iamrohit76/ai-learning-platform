import { getPlatformAnalytics } from "../services/adminAnalytics.service.js";

export const getPlatformAnalyticsController = async (req, res, next) => {
  try {
    const parsedDays = Number(req.query.days ?? 30);

    if (
      !Number.isSafeInteger(parsedDays) ||
      parsedDays < 1 ||
      parsedDays > 365
    ) {
      return res.status(400).json({
        success: false,
        message: "Days must be a whole number between 1 and 365.",
      });
    }

    const data = await getPlatformAnalytics({ days: parsedDays });

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
};
