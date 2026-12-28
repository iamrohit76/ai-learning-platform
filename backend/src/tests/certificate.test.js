import { beforeEach, expect, jest, test } from "@jest/globals";

const findOne = jest.fn();
const updateOne = jest.fn();
const getCourseProgress = jest.fn();
jest.unstable_mockModule("../models/Enrollment.js", () => ({ default: { findOne, updateOne } }));
jest.unstable_mockModule("../services/progress.service.js", () => ({ getCourseProgress }));
const { issueCourseCertificate } = await import("../services/certificate.service.js");

const student = { id: "student", name: "Student" };
const enrollment = { _id: "enrollment", course: { title: "Course" } };
function query(value) {
  return { select() { return this; }, populate() { return this; }, lean: async () => value };
}
beforeEach(() => jest.resetAllMocks());

test("requires the student's own published enrollment", async () => {
  findOne.mockReturnValue(query(null));
  await expect(issueCourseCertificate(student, "course")).rejects.toMatchObject({ statusCode: 403 });
  expect(findOne).toHaveBeenCalledWith(expect.objectContaining({ student: student.id, course: "course" }));
  expect(updateOne).not.toHaveBeenCalled();
});

test("incomplete progress cannot issue a certificate", async () => {
  findOne.mockReturnValue(query(enrollment));
  getCourseProgress.mockResolvedValue({ isCompleted: false });
  await expect(issueCourseCertificate(student, "course")).rejects.toMatchObject({ statusCode: 409 });
  expect(updateOne).not.toHaveBeenCalled();
});

test("concurrent claims return the stored certificate and retries never replace it", async () => {
  const certificate = { certificateId: "original", status: "issued" };
  findOne.mockReturnValueOnce(query(enrollment)).mockReturnValue(query({ ...enrollment, certificate }));
  getCourseProgress.mockResolvedValue({ isCompleted: true });
  updateOne.mockResolvedValue({ matchedCount: 0 });
  for (let i = 0; i < 2; i++) {
    await expect(issueCourseCertificate(student, "course")).resolves.toEqual(certificate);
  }
  expect(updateOne).toHaveBeenCalledTimes(1);
  expect(updateOne.mock.calls[0][0]).toMatchObject({ certificate: null, status: "completed" });
});
