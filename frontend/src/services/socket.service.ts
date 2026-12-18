
import { io, Socket } from "socket.io-client";

const SOCKET_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

let socket: Socket | null = null;

// CONNECT OR RECONNECT SOCKET
export const connectSocket = (accessToken?: string): Socket | null => {
  const token =
    accessToken || sessionStorage.getItem("accessToken");

  if (!token) {
    console.warn("Socket connection skipped: access token missing.");
    return null;
  }

  // Update authentication on an existing socket.
  if (socket) {
    socket.auth = { accessToken: token };

    if (socket.connected) {
      socket.disconnect().connect();
      return socket;
    }

    if (!socket.active) {
      socket.connect();
    }

    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { accessToken: token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on("connect", () => {
    console.log("Socket connected:", socket?.id);
  });

  socket.on("connect_error", (error) => {
    console.error("Socket connection error:", error.message);
  });

  socket.on("disconnect", (reason) => {
    console.log("Socket disconnected:", reason);
  });

  return socket;
};

// GET SOCKET INSTANCE
export const getSocket = (): Socket | null => socket;

// UPDATE SOCKET AFTER TOKEN REFRESH
export const updateSocketToken = (accessToken: string): void => {
  connectSocket(accessToken);
};

// DISCONNECT SOCKET
export const disconnectSocket = (): void => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
};
