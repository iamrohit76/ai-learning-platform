
import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { refreshAccessToken } from "./auth.service";
import {
  updateSocketToken,
  disconnectSocket,
} from "./socket.service";
import { clearAuthStorage, getStoredRefreshToken } from "./authStorage";

import { apiUrl } from "./apiUrl";

const api = axios.create({
  baseURL: apiUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

interface RetryRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _account?: string;
}

const renewals = new Map<string, Promise<string>>();

function accountId(): string | undefined {
  try { return JSON.parse(sessionStorage.getItem("user") || "{}")?.id; }
  catch { return undefined; }
}

function endSession() {
  disconnectSocket();
  clearAuthStorage();
  window.dispatchEvent(new Event("auth-change"));
  window.location.replace("/login");
}

// ADD ACCESS TOKEN TO REQUESTS
api.interceptors.request.use((config) => {
  const accessToken = sessionStorage.getItem("accessToken");

  if (accessToken) {
    (config as RetryRequestConfig)._account = accountId();
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

// HANDLE EXPIRED ACCESS TOKENS
api.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const originalRequest = error.config as
      | RetryRequestConfig
      | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      !originalRequest.headers.Authorization ||
      originalRequest._account !== accountId() ||
      !sessionStorage.getItem("accessToken") ||
      (originalRequest.url === "/users/change-password" &&
        (error.response.data as { message?: string })?.message === "Current password is incorrect.") ||
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/refresh-token")
    ) {
      return Promise.reject(error);
    }

    const sameToken = originalRequest.headers.Authorization === "Bearer " + sessionStorage.getItem("accessToken");
    if (originalRequest._retry) {
      if (sameToken) endSession();
      return Promise.reject(error);
    }
    originalRequest._retry = true;

    // A delayed 401 may arrive after another request has already renewed the session.
    if (!sameToken) {
      return api(originalRequest);
    }
    const session = getStoredRefreshToken();
    if (!session) {
      endSession();
      return Promise.reject(error);
    }

    try {
      let refreshPromise = renewals.get(session);
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken()
          .then((tokens) => {
            // Update Socket.IO with the refreshed access token
            updateSocketToken(tokens.accessToken);

            return tokens.accessToken;
          })
          .finally(() => {
            renewals.delete(session);
          });
        renewals.set(session, refreshPromise);
      }

      const newAccessToken = await refreshPromise;
      if (sessionStorage.getItem("accessToken") !== newAccessToken) return Promise.reject(error);

      // Retry the original API request
      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      if (getStoredRefreshToken() === session &&
        (!axios.isAxiosError(refreshError) || [400, 401, 403].includes(refreshError.response?.status ?? 0))) {
        endSession();
      }

      return Promise.reject(refreshError);
    }
  }
);

export default api;


