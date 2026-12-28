import api from "./api";

export type AdminRole = "admin" | "instructor" | "student";
export type AccountStatus = "active" | "inactive" | "suspended";

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: AdminRole;
  accountStatus: AccountStatus;
  isEmailVerified: boolean;
  profile: { avatar: string; bio: string; phone: string };
  enrollmentStats?: { total: number; completed: number };
  courseStats?: { total: number; published: number; pending: number };
  createdAt: string;
  updatedAt: string;
}

export interface StudentEnrollmentOverview {
  _id: string;
  status: "active" | "completed" | "cancelled";
  enrolledAt: string;
  completedAt?: string | null;
  course?: {
    _id: string;
    title: string;
    category: string;
    difficulty: string;
    status: string;
    thumbnail?: string;
    duration?: number;
  } | null;
  progress: {
    completedLessons: number;
    totalLessons: number;
    percentage: number;
    lastAccessedAt?: string | null;
  };
}

export interface StudentAttemptOverview {
  _id: string;
  status: string;
  obtainedMarks: number;
  totalMarks: number;
  percentage: number;
  isPassed: boolean;
  startedAt: string;
  submittedAt?: string | null;
  quiz?: { _id: string; title: string; totalMarks: number; passingMarks: number } | null;
}

export interface InstructorCourseOverview {
  _id: string;
  title: string;
  category: string;
  difficulty: string;
  status: string;
  duration: number;
  thumbnail?: string;
  createdAt: string;
  enrollmentCount: number;
  quizCount: number;
  moduleCount: number;
}

export interface AdminUserOverview {
  user: AdminUser;
  enrollments?: StudentEnrollmentOverview[];
  assessmentSummary?: {
    totalAttempts: number;
    completedAttempts: number;
    passedAttempts: number;
    averagePercentage: number | null;
  };
  recentAttempts?: StudentAttemptOverview[];
  courses?: InstructorCourseOverview[];
  courseSummary?: {
    totalCourses: number;
    publishedCourses: number;
    pendingCourses: number;
    draftCourses: number;
    rejectedCourses: number;
    totalEnrollments: number;
    totalQuizzes: number;
  };
}

export interface AdminUsersPage {
  users: AdminUser[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const getAdminUsers = async (params: {
  page: number;
  limit: number;
  search?: string;
  role?: AdminRole;
  accountStatus?: AccountStatus;
  sort?: "createdAt" | "-createdAt" | "name" | "-name";
}): Promise<AdminUsersPage> => {
  const response = await api.get<ApiResponse<AdminUsersPage>>("/users/admin/users", { params });
  return response.data.data;
};

export const getAdminUser = async (userId: string): Promise<AdminUser> => {
  const response = await api.get<ApiResponse<{ user: AdminUser }>>(`/users/admin/users/${userId}`);
  return response.data.data.user;
};

export const getAdminUserOverview = async (userId: string): Promise<AdminUserOverview> => {
  const response = await api.get<ApiResponse<AdminUserOverview>>(
    `/users/admin/users/${userId}/overview`
  );
  return response.data.data;
};

export const updateAdminUserRole = async (userId: string, role: AdminRole): Promise<AdminUser> => {
  const response = await api.patch<ApiResponse<{ user: AdminUser }>>(
    `/users/admin/users/${userId}/role`,
    { role }
  );
  return response.data.data.user;
};

export const updateAdminUserStatus = async (
  userId: string,
  accountStatus: AccountStatus
): Promise<AdminUser> => {
  const response = await api.patch<ApiResponse<{ user: AdminUser }>>(
    `/users/admin/users/${userId}/status`,
    { accountStatus }
  );
  return response.data.data.user;
};

export const deleteAdminStudent = async (userId: string): Promise<void> => {
  await api.delete(`/users/admin/users/${userId}`);
};
