import { searchCourses, searchLessons, searchModules } from "../services/search.service.js";

export const searchController = async (req, res, next) => {
  try {
    const type = req.query.type ?? "course";
    if (!["course", "module", "lesson"].includes(type)) {
      return res.status(400).json({ success: false, message: "This search resource type is not available yet." });
    }

    const searcher = { course: searchCourses, module: searchModules, lesson: searchLessons }[type];
    const data = await searcher({ query: req.query, user: req.user });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return next(error);
  }
};
