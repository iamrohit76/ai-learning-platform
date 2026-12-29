import { afterEach, expect, jest, test } from "@jest/globals";
import AdmZip from "adm-zip";
import cloudinary from "../config/cloudinary.js";
import { uploadImageBufferToCloudinary, deleteCloudinaryImage } from "../services/cloudinaryImage.service.js";

jest.mock("pdf-parse", () => jest.requireActual("pdf-parse/lib/pdf-parse.js"));
const { extractDocumentText } = await import("../services/document-processing.service.js");

afterEach(() => jest.restoreAllMocks());

test("text uploads preserve Unicode and trim whitespace", async () => {
  await expect(extractDocumentText({
    originalname: "Lesson.TXT", buffer: Buffer.from("  नमस्ते 🌍\n"),
  })).resolves.toBe("नमस्ते 🌍");
});

test("extracts text from a DOCX archive", async () => {
  const zip = new AdmZip();
  zip.addFile("word/document.xml", Buffer.from(
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:body><w:p><w:r><w:t>Course notes</w:t></w:r></w:p></w:body></w:document>'
  ));
  await expect(extractDocumentText({
    originalname: "notes.docx", buffer: zip.toBuffer(),
  })).resolves.toBe("Course notes");
});

test.each([
  ["empty.txt", "  ", /no readable text/i],
  ["bad.txt", [255], /encoding|encoded/i],
  ["bad.docx", "invalid", /extraction failed/i],
  ["notes.csv", "a,b", /unsupported document format/i],
])("rejects %s", async (originalname, data, error) => {
  await expect(extractDocumentText({ originalname, buffer: Buffer.from(data) }))
    .rejects.toThrow(error);
});

test("rejects a missing upload", async () => {
  await expect(extractDocumentText(null)).rejects.toThrow(/valid uploaded file/i);
});

function configureStorage(secret = "test") {
  jest.replaceProperty(process, "env", {
    ...process.env, CLOUDINARY_CLOUD_NAME: "test", CLOUDINARY_API_KEY: "test",
    CLOUDINARY_API_SECRET: secret,
  });
}

const file = { buffer: Buffer.from("image bytes") };

test("missing storage credentials prevent uploads and cleanup calls", async () => {
  configureStorage("");
  const destroy = jest.spyOn(cloudinary.uploader, "destroy").mockResolvedValue({});
  const upload = jest.spyOn(cloudinary.uploader, "upload_stream").mockImplementation(jest.fn());
  expect(() => uploadImageBufferToCloudinary(file)).toThrow(expect.objectContaining({ statusCode: 503 }));
  await deleteCloudinaryImage("old");
  expect(destroy).not.toHaveBeenCalled();
  expect(upload).not.toHaveBeenCalled();
});

test("streams image bytes to the requested folder", async () => {
  configureStorage();
  const result = { secure_url: "https://example.org/image.png" };
  const end = jest.fn();
  const upload = jest.spyOn(cloudinary.uploader, "upload_stream")
    .mockImplementation((options, done) => ({ end(bytes) { end(bytes); done(null, result); } }));
  await expect(uploadImageBufferToCloudinary(file, "avatars")).resolves.toEqual(result);
  expect(upload).toHaveBeenCalledWith({ folder: "avatars", resource_type: "image" }, expect.any(Function));
  expect(end).toHaveBeenCalledWith(file.buffer);
});

test.each([[new Error("provider error"), null], [null, {}]])(
  "returns 502 for an unsuccessful upload %#", async (error, result) => {
    configureStorage();
    jest.spyOn(cloudinary.uploader, "upload_stream")
      .mockImplementation((options, done) => ({ end: () => done(error, result) }));
    await expect(uploadImageBufferToCloudinary(file)).rejects.toMatchObject({ statusCode: 502 });
  }
);

test("failure to clean up an old image is logged without failing the update", async () => {
  configureStorage();
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  const destroy = jest.spyOn(cloudinary.uploader, "destroy").mockRejectedValue(new Error("offline"));
  await expect(deleteCloudinaryImage("old")).resolves.toBeUndefined();
  expect(destroy).toHaveBeenCalledWith("old", { resource_type: "image" });
  expect(log).toHaveBeenCalledWith(expect.any(String), "offline");
});
