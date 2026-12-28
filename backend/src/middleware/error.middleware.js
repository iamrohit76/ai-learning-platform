
export const notFoundHandler = (req, res, next) => {
  const error = new Error(
    `Route not found: ${req.method} ${req.originalUrl}`
  );

  error.statusCode = 404;
  next(error);
};

export const errorHandler = (error, req, res, next) => {
  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || "Internal Server Error";

  // Ensure valid HTTP status code
  if (
    !Number.isInteger(statusCode) ||
    statusCode < 400 ||
    statusCode > 599
  ) {
    statusCode = 500;
  }

  if (error.name === "MulterError") {
    statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  }

  // MongoDB duplicate key error
  if (error.code === 11000) {
    statusCode = 409;
    message = "A record with this information already exists.";
  }

  // Invalid MongoDB ObjectId
  if (error.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource ID.";
  }

  // Mongoose validation error
  if (error.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed.";

    if (process.env.NODE_ENV !== "production") {
      error.details = Object.values(error.errors).map((item) => ({
        field: item.path,
        message: item.message,
      }));
    }
  }

  // Invalid JSON request
  if (
    error instanceof SyntaxError &&
    error.status === 400 &&
    "body" in error
  ) {
    statusCode = 400;
    message = "Invalid JSON request body.";
  }

  console.error("API Error:", {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    message: error.message,
  });

  const response = {
    success: false,
    message:
      statusCode >= 500 && process.env.NODE_ENV === "production"
        ? "Internal Server Error"
        : message,
  };

  // Detailed validation errors only in development
  if (
    process.env.NODE_ENV !== "production" &&
    error.details
  ) {
    response.errors = error.details;
  }

  return res.status(statusCode).json(response);
};
