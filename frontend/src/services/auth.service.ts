
import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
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
    verificationToken?: string;
  };
}

export interface LoginResponse extends ApiResponse {
  data?: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
  };
}

export const registerUser = async (
  name: string,
  email: string,
  password: string
): Promise<RegisterResponse> => {
  const response = await API.post<RegisterResponse>(
    "/auth/register",
    { name, email, password }
  );

  return response.data;
};

export const verifyEmail = async (
  token: string
): Promise<ApiResponse> => {
  const response = await API.post<ApiResponse>(
    "/auth/verify-email",
    { token }
  );

  return response.data;
};

export const loginUser = async (
  email: string,
  password: string
): Promise<LoginResponse> => {
  const response = await API.post<LoginResponse>(
    "/auth/login",
    { email, password }
  );

  return response.data;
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
