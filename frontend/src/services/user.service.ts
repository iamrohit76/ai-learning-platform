
import api from "./api";
import { isAxiosError } from "axios";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  isEmailVerified: boolean;
  accountStatus: string;
  profile: {
    avatar: string;
    bio: string;
    phone: string;
    studyTrack?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

interface ProfileResponse {
  success: boolean;
  message: string;
  data: {
    user: UserProfile;
  };
}

interface UpdateProfileData {
  name?: string;
  bio?: string;
  phone?: string;
  studyTrack?: string;
  avatar?: string;
}

interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

// GET LOGGED-IN USER PROFILE
export const getMyProfile = async (): Promise<UserProfile> => {
  const response = await api.get<ProfileResponse>("/users/profile");
  return response.data.data.user;
};

// UPDATE USER PROFILE
export const updateMyProfile = async (
  profileData: UpdateProfileData
): Promise<UserProfile> => {
  const response = await api.patch<ProfileResponse>(
    "/users/profile",
    profileData
  );

  return response.data.data.user;
};

// CHANGE USER PASSWORD
export const changeMyPassword = async (
  passwordData: ChangePasswordData
) => {
  const response = await api.patch(
    "/users/change-password",
    passwordData
  );

  return response.data;
};

// UPLOAD PROFILE AVATAR IMAGE
export const uploadProfileAvatar = async (file: File): Promise<UserProfile> => {
  const formData = new FormData();
  formData.append("avatar", file);
  try {
    const response = await api.post<ProfileResponse>("/users/profile/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data.data.user;
  } catch (error) {
    if (!isAxiosError(error)) throw error;
    const status = error.response?.status;
    if (status === 413) throw new Error("Choose an image no larger than 5 MB.", { cause: error });
    if (status && status < 500 && error.response?.data?.message) {
      throw new Error(error.response.data.message, { cause: error });
    }
    throw new Error("Profile image upload failed. Please try again or contact support if it continues.", { cause: error });
  }
};
