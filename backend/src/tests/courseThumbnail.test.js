import { afterEach, describe, expect, jest, test } from "@jest/globals";
import Course from "../models/Course.js";

jest.unstable_mockModule("../services/cloudinaryImage.service.js", () => ({
  deleteCloudinaryImage: jest.fn(),
  uploadImageBufferToCloudinary: jest.fn(),
}));

const { uploadCourseThumbnail } = await import("../services/course.service.js");
const { uploadImageBufferToCloudinary } = await import(
  "../services/cloudinaryImage.service.js"
);

describe("course thumbnail authorization", () => {
  afterEach(() => jest.restoreAllMocks());

  test("rejects an instructor who does not own the course before uploading", async () => {
    const course = {
      _id: "507f1f77bcf86cd799439011",
      instructor: { toString: () => "507f1f77bcf86cd799439012" },
    };
    jest.spyOn(Course, "findById").mockReturnValue({
      select: jest.fn().mockResolvedValue(course),
    });

    await expect(
      uploadCourseThumbnail(
        course._id,
        { buffer: Buffer.from("image") },
        { id: "507f1f77bcf86cd799439013", role: "instructor" }
      )
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(uploadImageBufferToCloudinary).not.toHaveBeenCalled();
  });
});
