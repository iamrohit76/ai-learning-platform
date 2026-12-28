import { afterAll, afterEach, expect, jest, test } from "@jest/globals";
import { Readable } from "node:stream";
import { v2 as cloudinary } from "cloudinary";
import User from "../models/User.js";
import { uploadImage, validateUploadedImage } from "../middleware/upload.middleware.js";

const originalEnv = process.env;
process.env = {
  ...originalEnv,
  CLOUDINARY_CLOUD_NAME: "test-cloud",
  CLOUDINARY_API_KEY: "test-key",
  CLOUDINARY_API_SECRET: "test-secret",
};
const { uploadProfileAvatarController } = await import("../controllers/user.controller.js");
afterAll(() => { process.env = originalEnv; });
afterEach(() => jest.restoreAllMocks());

test("configures storage, accepts a multipart avatar and saves the secure URL", async () => {
  expect(cloudinary.config()).toMatchObject({
    cloud_name: "test-cloud", api_key: "test-key", api_secret: "test-secret",
  });
  const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
  const body = Buffer.concat([
    Buffer.from('--avatarBoundary\r\nContent-Disposition: form-data; name="avatar"; filename="photo.png"\r\nContent-Type: image/png\r\n\r\n'),
    image, Buffer.from("\r\n--avatarBoundary--\r\n"),
  ]);
  const req = Readable.from([body]);
  req.headers = { "content-type": "multipart/form-data; boundary=avatarBoundary", "content-length": String(body.length) };
  req.user = { id: "student" };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  await new Promise((resolve, reject) => uploadImage.single("avatar")(req, res, err => err ? reject(err) : resolve()));
  const next = jest.fn();
  validateUploadedImage(req, res, next);
  expect(next).toHaveBeenCalledWith();
  const url = "https://example.org/photo.png";
  const end = jest.fn();
  jest.spyOn(cloudinary.uploader, "upload_stream").mockImplementation((options, done) => ({
    end: end.mockImplementation(() => done(null, { secure_url: url })),
  }));
  const user = { profile: { bio: "Student" }, save: jest.fn() };
  jest.spyOn(User, "findById").mockResolvedValue(user);
  await uploadProfileAvatarController(req, res, err => { throw err; });
  expect(end).toHaveBeenCalledWith(image);
  expect(user.save).toHaveBeenCalled();
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json.mock.calls[0][0].data.user.profile).toEqual({ avatar: url, bio: "Student" });
});
