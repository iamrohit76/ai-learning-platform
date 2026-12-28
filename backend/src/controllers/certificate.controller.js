import { z } from "zod";
import { issueCourseCertificate } from "../services/certificate.service.js";

const params = z.object({ courseId: z.string().regex(/^[a-f\d]{24}$/i) });

export async function issueCertificate(req, res, next) {
  try {
    const result = params.safeParse(req.params);
    if (!result.success) return res.status(400).json({ success: false, message: "Invalid course ID." });
    const data = await issueCourseCertificate(req.user, result.data.courseId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
}
