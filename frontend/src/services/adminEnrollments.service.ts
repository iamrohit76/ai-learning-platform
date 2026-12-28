import api from "./api";

export type EnrollmentStatus = "active" | "completed" | "cancelled";
export interface AdminEnrollment {
  _id: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  completedAt?: string | null;
  student: { _id: string; name: string; email: string } | null;
  course: { _id: string; title: string; instructor: { _id: string; name: string; email: string } | null } | null;
  progress: { completedLessons: number; totalLessons: number; percentage: number | null; lastProgressAt: string | null };
}
export interface AdminEnrollmentPage {
  enrollments: AdminEnrollment[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}
export async function getAdminEnrollments(params: { page: number; limit: number; search?: string; status?: EnrollmentStatus; courseId?: string; instructorId?: string }): Promise<AdminEnrollmentPage> {
  const response = await api.get<{ success: boolean; data: AdminEnrollmentPage }>("/enrollments/admin", { params });
  return response.data.data;
}
