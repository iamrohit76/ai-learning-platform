import api from "./api";

export type AnnouncementAudience = "course" | "students" | "instructors" | "everyone";

export interface Announcement {
  _id: string;
  title: string;
  message: string;
  targetAudience?: AnnouncementAudience;
  course?: string | { _id: string; title: string } | null;
  instructor?: string | { _id: string; name: string; email?: string; role?: string };
  status: "draft" | "published" | "archived";
  publishedAt: string | null;
  notificationsSentAt?: string | null;
  createdAt: string;
}

interface AnnouncementResponse {
  success: boolean;
  data: {
    announcements: Announcement[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  };
}

export async function getCourseAnnouncements(courseId: string, page = 1, limit = 50) {
  const response = await api.get<AnnouncementResponse>(`/announcements/course/${courseId}`, {
    params: { page, limit },
  });
  return response.data.data;
}

export async function getAllCourseAnnouncements(courseId: string): Promise<Announcement[]> {
  const firstPage = await getCourseAnnouncements(courseId, 1, 50);
  if (firstPage.pagination.totalPages <= 1) return firstPage.announcements;
  const rest = await Promise.all(
    Array.from({ length: firstPage.pagination.totalPages - 1 }, (_, index) =>
      getCourseAnnouncements(courseId, index + 2, 50)
    )
  );
  return [...firstPage.announcements, ...rest.flatMap((result) => result.announcements)];
}

export async function getPlatformAnnouncements(page = 1, limit = 20) {
  const response = await api.get<AnnouncementResponse>("/announcements/platform", {
    params: { page, limit },
  });
  return response.data.data;
}

interface ManagedAnnouncementResponse {
  success: boolean;
  data: {
    announcements: Announcement[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  };
}
interface SingleAnnouncementResponse {
  success: boolean;
  data: { announcement: Announcement };
}

export async function getManagedAnnouncements(
  page = 1,
  limit = 20,
  filters: { status?: string; targetAudience?: string; search?: string } = {}
) {
  const response = await api.get<ManagedAnnouncementResponse>("/announcements", {
    params: { page, limit, ...filters },
  });
  return response.data.data;
}

export async function createAnnouncement(input: {
  title: string;
  message: string;
  courseId?: string;
  targetAudience?: AnnouncementAudience;
}) {
  const response = await api.post<SingleAnnouncementResponse>("/announcements", input);
  return response.data.data.announcement;
}

export async function updateAnnouncement(
  id: string,
  input: {
    title?: string;
    message?: string;
    courseId?: string | null;
    targetAudience?: AnnouncementAudience;
  }
) {
  const response = await api.patch<SingleAnnouncementResponse>(`/announcements/${id}`, input);
  return response.data.data.announcement;
}

export async function deleteAnnouncement(id: string) {
  const response = await api.delete<{ success: boolean; message: string }>(`/announcements/${id}`);
  return response.data;
}

export async function updateAnnouncementStatus(
  id: string,
  status: "published" | "archived",
  sendEmail = false
) {
  const response = await api.patch<{
    success: boolean;
    data: {
      announcement: Announcement;
      notificationsCreated: number;
      emailsSent?: number;
      notificationError: string | null;
    };
  }>(`/announcements/${id}/status`, { status, sendEmail });
  return response.data.data;
}
