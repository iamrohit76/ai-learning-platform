import api from "./api";

export interface DailyCount {
  date: string;
  count: number;
}

export interface CategoryDistributionItem {
  category: string;
  count: number;
  published: number;
}

export interface RecentRegistration {
  _id: string;
  name: string;
  email: string;
  role: "student" | "instructor" | "admin";
  accountStatus: "active" | "inactive" | "suspended";
  isEmailVerified: boolean;
  profile?: { avatar?: string };
  createdAt: string;
}

export interface PendingCourseApproval {
  _id: string;
  title: string;
  category: string;
  difficulty: string;
  thumbnail?: string;
  instructor?: { _id: string; name: string; email?: string };
  review?: { submittedAt?: string | null };
  createdAt: string;
}

export interface RecentAnnouncementSummary {
  _id: string;
  title: string;
  status: "draft" | "published" | "archived";
  targetAudience?: "course" | "students" | "instructors" | "everyone";
  course?: { _id: string; title: string } | null;
  instructor?: { _id: string; name: string } | null;
  publishedAt?: string | null;
  createdAt: string;
}

export interface PlatformActivityItem {
  id: string;
  type: "registration" | "enrollment" | "assessment" | "course";
  title: string;
  detail: string;
  timestamp: string;
}

export interface PlatformAnalytics {
  users: {
    total: number;
    active: number;
    inactive: number;
    suspended: number;
    students: number;
    instructors: number;
    administrators: number;
    trend: DailyCount[];
    studentTrend: DailyCount[];
  };
  courses: {
    total: number;
    published: number;
    draft: number;
    pending: number;
    rejected: number;
    archived: number;
    trend: DailyCount[];
    categoryDistribution: CategoryDistributionItem[];
    mostEnrolled: Array<{
      courseId: string;
      title: string;
      category?: string;
      status?: string;
      enrollments: number;
    }>;
  };
  enrollments: {
    total: number;
    active: number;
    completed: number;
    cancelled: number;
    trend: DailyCount[];
  };
  progress: {
    completedRecords: number;
    activeLearners: number;
    completionRate: number | null;
    learningActivityTrend: DailyCount[];
  };
  quizzes: {
    totalQuizzes: number;
    totalAttempts: number;
    completedAttempts: number;
    averagePercentage: number | null;
    passedAttempts: number;
    failedAttempts: number;
    trend: DailyCount[];
  };
  moderation: {
    openReports: number;
    aiDraftsPending: number;
  };
  recentRegistrations: RecentRegistration[];
  pendingCourseApprovals: PendingCourseApproval[];
  recentAnnouncements: RecentAnnouncementSummary[];
  recentActivities: PlatformActivityItem[];
}

interface PlatformAnalyticsResponse {
  success: boolean;
  data: PlatformAnalytics;
}

export const getPlatformAnalytics = async (days = 30): Promise<PlatformAnalytics> => {
  const response = await api.get<PlatformAnalyticsResponse>("/admin/analytics/overview", {
    params: { days },
  });
  return response.data.data;
};
