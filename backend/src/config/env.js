
const requiredVariables = [
  "MONGODB_URI",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
];

const validateEnv = () => {
  const missing = requiredVariables.filter(
    (key) => !process.env[key]?.trim()
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(", ")}`
    );
  }

  // Validate JWT secret strength
  const accessSecret = process.env.JWT_ACCESS_SECRET;
  const refreshSecret = process.env.JWT_REFRESH_SECRET;

  if (accessSecret.length < 32) {
    throw new Error(
      "JWT_ACCESS_SECRET must contain at least 32 characters."
    );
  }

  if (refreshSecret.length < 32) {
    throw new Error(
      "JWT_REFRESH_SECRET must contain at least 32 characters."
    );
  }

  if (accessSecret === refreshSecret) {
    throw new Error(
      "JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different."
    );
  }

  // Validate PORT if provided
  if (process.env.PORT) {
    const port = Number(process.env.PORT);

    if (
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535
    ) {
      throw new Error("PORT must be a valid port number.");
    }
  }

  // Validate CLIENT_URL if provided
  if (process.env.CLIENT_URL) {
    try {
      const clientUrl = new URL(process.env.CLIENT_URL);

      if (!["http:", "https:"].includes(clientUrl.protocol)) {
        throw new Error();
      }
    } catch {
      throw new Error("CLIENT_URL must be a valid HTTP or HTTPS URL.");
    }
  }

  console.log("Environment variables validated successfully.");
};

export default validateEnv;
