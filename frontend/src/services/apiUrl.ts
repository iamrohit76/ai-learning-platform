// Keep login, authenticated requests and realtime events on the same server.
export const apiUrl = import.meta.env.VITE_API_BASE_URL?.trim() ||
  (import.meta.env.DEV ? "http://localhost:5000/api" : "/api");
