import cloudinary from "../config/cloudinary.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

export const uploadImageBufferToCloudinary = (file, folder = "ai-learning-platform/images") => {
  if (!isCloudinaryConfigured()) {
    throw createError(
      "Cloudinary storage is not configured. Please provide a valid image URL instead.",
      503
    );
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result?.secure_url) {
          return reject(createError("Image storage could not complete the upload. Please try again.", 502));
        }
        return resolve(result);
      }
    );

    uploadStream.end(file.buffer);
  });
};

export const deleteCloudinaryImage = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (error) {
    console.error("Failed to remove old Cloudinary image:", error.message);
  }
};
