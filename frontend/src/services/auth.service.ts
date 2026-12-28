
import axios from "axios";
import { apiUrl } from "./apiUrl";
import {
  getStoredRefreshToken,
  storeRefreshedTokens,
} from "./authStorage";

const API = axios.create({
  baseURL: apiUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface ApiResponse {
  success: boolean;
  message: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isEmailVerified: boolean;
}

export interface RegisterResponse extends ApiResponse {
  data?: {
    user: AuthUser;
    verificationSent?: boolean;
  };
}

export interface TokenData {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends ApiResponse {
  data?: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
  };
}

export interface RefreshResponse extends ApiResponse {
  data: TokenData;
}

export const registerUser = async (
  name: string,
  email: string,
  password: string,
  role: "student" | "instructor" = "student",
): Promise<RegisterResponse> => {
  const response = await API.post<RegisterResponse>(
    "/auth/register",
    { name, email, password, role }
  );

  return response.data;
};

export const verifyEmail = async (
  token: string
): Promise<RegisterResponse> => {
  const response = await API.post<RegisterResponse>(
    "/auth/verify-email",
    { token }
  );

  return response.data;
};

export const loginUser = async (
  email: string,
  password: string,
  role?: "student" | "instructor" | "admin",
  rememberMe = false,
): Promise<LoginResponse> => {
  const response = await API.post<LoginResponse>(
    "/auth/login",
    { email, password, role, rememberMe }
  );

  return response.data;
};

// REFRESH ACCESS AND REFRESH TOKENS
export const refreshAccessToken = async (): Promise<TokenData> => {
  const refreshToken = getStoredRefreshToken();

  if (!refreshToken) {
    throw new Error("Refresh token not found. Please login again.");
  }

  const response = await API.post<RefreshResponse>(
    "/auth/refresh-token",
    { refreshToken }
  );

  const tokens = response.data.data;

  if (!tokens?.accessToken || !tokens.refreshToken || getStoredRefreshToken() !== refreshToken) {
    throw new Error("Session changed during token renewal.");
  }
  storeRefreshedTokens(tokens);

  return tokens;
};

export const forgotPassword = async (
  email: string
): Promise<ApiResponse> => {
  const response = await API.post<ApiResponse>(
    "/auth/forgot-password",
    { email }
  );

  return response.data;
};

export const resetPassword = async (
  token: string,
  newPassword: string
): Promise<ApiResponse> => {
  const response = await API.post<ApiResponse>(
    "/auth/reset-password",
    { token, newPassword }
  );

  return response.data;
};

export const logoutUser = async (): Promise<void> => {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) return;
  try {
    await API.post("/auth/logout", { refreshToken });
  } catch {
    // Best-effort revocation; local session still clears
  }
};
