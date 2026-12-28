
import swaggerJsdoc from "swagger-jsdoc";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProduction = process.env.NODE_ENV === "production";

const options = {
  definition: {
    openapi: "3.0.0",

    info: {
      title: "LearnSphere API",
      version: "1.0.0",
      description:
        "API documentation for LearnSphere, an AI-powered learning and assessment platform.",
    },

    servers: [
      {
        url: isProduction
          ? process.env.API_BASE_URL
          : "http://localhost:5000",
        description: isProduction
          ? "Production server"
          : "Development server",
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your JWT access token.",
        },
      },
    },
  },

  apis: [
    path.resolve(__dirname, "../routes/*.js"),
  ],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
