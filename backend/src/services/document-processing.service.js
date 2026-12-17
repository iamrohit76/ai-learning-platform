
import { createRequire } from "module";
import mammoth from "mammoth";
import path from "path";

const require = createRequire(import.meta.url);
const pdf = require("pdf-parse");

// Extract text from uploaded documents
export const extractDocumentText = async (file) => {
  if (!file || !file.buffer) {
    throw new Error("A valid uploaded file is required");
  }

  const extension = path
    .extname(file.originalname)
    .toLowerCase();

  let extractedText = "";

  try {
    // PDF extraction
    if (extension === ".pdf") {
      const result = await pdf(file.buffer);
      extractedText = result.text;
    }

    // DOCX extraction
    else if (extension === ".docx") {
      const result = await mammoth.extractRawText({
        buffer: file.buffer,
      });

      extractedText = result.value;
    }

    // TXT extraction
    else if (extension === ".txt") {
      extractedText = new TextDecoder("utf-8", {
        fatal: true,
      }).decode(file.buffer);
    } else {
      throw new Error("Unsupported document format");
    }

    extractedText = extractedText.trim();

    if (!extractedText) {
      throw new Error("No readable text found in document");
    }

    return extractedText;
  } catch (error) {
    throw new Error(
      `Document text extraction failed: ${error.message}`
    );
  }
};
