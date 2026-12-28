import { randomUUID } from "node:crypto";
import Enrollment from "../models/Enrollment.js";
import { getCourseProgress } from "./progress.service.js";

export async function issueCourseCertificate(student, courseId) {
  const owner = { student: student.id, course: courseId };
  const enrollment = await Enrollment.findOne({ ...owner, status: { $in: ["active", "completed"] } })
    .select("+certificate").populate({ path: "course", match: { status: "published" }, select: "title" }).lean();
  if (!enrollment?.course) {
    throw Object.assign(new Error("An enrollment in a published course is required."), { statusCode: 403 });
  }
  if (enrollment.certificate) return enrollment.certificate;

  const progress = await getCourseProgress(student.id, courseId);
  if (!progress.isCompleted) {
    throw Object.assign(new Error("Complete all published lessons first."), { statusCode: 409 });
  }
  const certificate = {
    certificateId: randomUUID(), courseTitle: enrollment.course.title,
    studentName: student.name, issuedAt: new Date(), status: "issued",
  };
  // Only the first request can write the snapshot. Retries read the same record.
  const filter = { ...owner, _id: enrollment._id, status: "completed" };
  await Enrollment.updateOne({ ...filter, certificate: null }, { $set: { certificate } }, { runValidators: true });
  const saved = await Enrollment.findOne(filter).select("+certificate").lean();
  if (!saved?.certificate) {
    throw Object.assign(new Error("Enrollment changed. Refresh your progress."), { statusCode: 409 });
  }
  return saved.certificate;
}
