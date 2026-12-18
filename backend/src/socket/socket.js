
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

let io;

export const initializeSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // SOCKET.IO AUTHENTICATION MIDDLEWARE
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.accessToken;

      if (!token) {
        return next(new Error("Authentication required."));
      }

      // Verify JWT access token
      const decoded = jwt.verify(
        token,
        process.env.JWT_ACCESS_SECRET
      );

      if (!decoded.sub) {
        return next(new Error("Invalid authentication token."));
      }

      // Find user in database
      const user = await User.findById(decoded.sub).select(
        "_id name email role accountStatus isEmailVerified"
      );

      if (!user) {
        return next(new Error("User no longer exists."));
      }

      // Check account status
      if (user.accountStatus !== "active") {
        return next(new Error("Your account is not active."));
      }

      // Check email verification
      if (!user.isEmailVerified) {
        return next(new Error("Please verify your email first."));
      }

      // Attach authenticated user to socket
      socket.data.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      };

      next();
    } catch (error) {
      if (error.name === "TokenExpiredError") {
        return next(new Error("Access token has expired."));
      }

      if (error.name === "JsonWebTokenError") {
        return next(new Error("Invalid access token."));
      }

      console.error("Socket authentication error:", error.message);
      return next(new Error("Socket authentication failed."));
    }
  });

  // SOCKET CONNECTION
  io.on("connection", (socket) => {
    const user = socket.data.user;

    // Join private room for this authenticated user
    socket.join(`user_${user.id}`);

    console.log(
      `Authenticated socket connected: ${user.id}`
    );

    socket.on("disconnect", () => {
      console.log(
        `Socket disconnected: ${user.id}`
      );
    });
  });

  return io;
};

// GET SOCKET.IO INSTANCE
export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized.");
  }

  return io;
};
