import { z } from "zod";
import { listPublishedCourses, getPublicOverview } from "../services/publicCatalog.service.js";

const filters = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(24).default(3),
}).strict();

export async function publicCatalog(req, res, next) {
  const query = filters.safeParse(req.query);
  if (!query.success) return res.status(400).json({ success: false, message: "Invalid course filters." });
  try {
    const result = await listPublishedCourses(query.data);
    res.json({ success: true, ...result });
  } catch (error) { next(error); }
}

export async function publicOverview(req, res, next) {
  try {
    const data = await getPublicOverview();
    res.set("Cache-Control", "public, max-age=60").json({ success: true, data });
  } catch (error) { next(error); }
}
