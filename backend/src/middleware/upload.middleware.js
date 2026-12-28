
import multer from "multer";
import AdmZip from "adm-zip";
import path from "path";

const allowedMimeTypes = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
};

const storage = multer.memoryStorage();

const fileFilter = (req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const expectedMimeType = allowedMimeTypes[extension];

  if (!expectedMimeType || file.mimetype !== expectedMimeType) {
    return callback(
      new Error("Only valid PDF, DOCX and TXT files are allowed.")
    );
  }

  callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
});

// Verify actual uploaded file content
export const validateUploadedFile = (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a file",
      });
    }

    const { buffer, originalname } = req.file;
    const extension = path.extname(originalname).toLowerCase();

    // PDF signature validation
    if (extension === ".pdf") {
      const signature = buffer.subarray(0, 5).toString("ascii");

      if (signature !== "%PDF-") {
        return res.status(400).json({
          success: false,
          message: "Invalid PDF file content",
        });
      }
    }

    // DOCX structure validation
    if (extension === ".docx") {
      const zip = new AdmZip(buffer);
      const entries = zip.getEntries().map((entry) => entry.entryName);

      const hasContentTypes = entries.includes("[Content_Types].xml");
      const hasWordDocument = entries.includes("word/document.xml");

      if (!hasContentTypes || !hasWordDocument) {
        return res.status(400).json({
          success: false,
          message: "Invalid DOCX document structure",
        });
      }
    }

    // TXT UTF-8 validation
    if (extension === ".txt") {
      try {
        const text = new TextDecoder("utf-8", {
          fatal: true,
        }).decode(buffer);

        if (text.includes("\u0000")) {
          throw new Error("Binary content detected");
        }
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid UTF-8 text file",
        });
      }
    }

    next();
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "File validation failed",
    });
  }
};

export default upload;

const allowedImageMimeTypes = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

const imageFileFilter = (req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const expectedMimeType = allowedImageMimeTypes[extension];

  if (!expectedMimeType || file.mimetype !== expectedMimeType) {
    return callback(Object.assign(
      new Error("Only JPEG, PNG, WEBP, and GIF images are allowed."),
      { statusCode: 400 }
    ));
  }

  callback(null, true);
};

export const uploadImage = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

export const validateUploadedImage = (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an image file.",
      });
    }

    const { buffer, originalname } = req.file;
    const extension = path.extname(originalname).toLowerCase();

    if (buffer.length < 12) {
      return res.status(400).json({
        success: false,
        message: "Invalid image file.",
      });
    }

    if ((extension === ".jpg" || extension === ".jpeg") && !(buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)) {
      return res.status(400).json({ success: false, message: "Invalid JPEG image content." });
    }

    if (extension === ".png" && !(buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47)) {
      return res.status(400).json({ success: false, message: "Invalid PNG image content." });
    }

    if (extension === ".gif" && buffer.subarray(0, 4).toString("ascii") !== "GIF8") {
      return res.status(400).json({ success: false, message: "Invalid GIF image content." });
    }

    if (
      extension === ".webp" &&
      !(buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP")
    ) {
      return res.status(400).json({ success: false, message: "Invalid WEBP image content." });
    }

    return next();
  } catch {
    return res.status(400).json({
      success: false,
      message: "Image validation failed.",
    });
  }
};
