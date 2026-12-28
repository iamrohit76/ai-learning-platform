
import "dotenv/config";

import http from "http";

import app from "./app.js";
import connectDB from "./config/db.js";
import validateEnv from "./config/env.js";
import { initializeSocket } from "./socket/socket.js";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  let httpServer;

  try {
    // Validate environment variables
    validateEnv();

    // Connect MongoDB
    await connectDB();

    // Create HTTP server
    httpServer = http.createServer(app);

    // Initialize Socket.IO
    const io = initializeSocket(httpServer);

    // Start HTTP server
    await new Promise((resolve, reject) => {
      httpServer.once("error", reject);

      httpServer.listen(PORT, () => {
        httpServer.removeListener("error", reject);
        resolve();
      });
    });

    console.log(`Server running on port ${PORT}`);
    console.log("Socket.IO server initialized successfully");

    // Graceful shutdown
    const shutdown = async (signal) => {
      console.log(`${signal} received. Shutting down server...`);

      httpServer.close(async (error) => {
        if (error) {
          console.error("HTTP server shutdown error:", error);
          process.exit(1);
        }

        try {
          // Close Socket.IO
          await new Promise((resolve) => {
            io.close(resolve);
          });

          // Close MongoDB
          await import("mongoose").then(({ default: mongoose }) =>
            mongoose.connection.close()
          );

          console.log("Server shut down successfully.");
          process.exit(0);
        } catch (shutdownError) {
          console.error(
            "Graceful shutdown failed:",
            shutdownError.message
          );
          process.exit(1);
        }
      });
    };

    process.once("SIGTERM", () => shutdown("SIGTERM"));
    process.once("SIGINT", () => shutdown("SIGINT"));

  } catch (error) {
    console.error(
      "Application startup failed:",
      error.message
    );

    if (httpServer?.listening) {
      httpServer.close();
    }

    process.exit(1);
  }
};

startServer();
