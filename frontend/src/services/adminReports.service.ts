import api from "./api";

export type ReportStatus = "open" | "under_review" | "resolved" | "dismissed";
export type ReportTargetType = "course" | "lesson" | "material" | "quiz" | "user";
export type ReportPriority = "low" | "medium" | "high";
export type ReportReason =
  | "inappropriate_content"
  | "copyright"
  | "inaccurate_info"
  | "spam"
  | "broken_content"
  | "harassment"
  | "other";
export type ResolutionAction =
  | "none"
  | "content_unpublished"
  | "content_archived"
  | "user_warned"
  | "user_suspended"
  | "dismissed";

export interface ReportHistoryEntry {
  action: string;
  status: ReportStatus;
  resolutionAction: ResolutionAction;
  note: string;
  performedBy?: { _id: string; name: string; email?: string; role?: string } | null;
  performedAt: string;
}

export interface ContentReport {
  _id: string;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  course?: { _id: string; title: string; status?: string } | null;
  reportedBy?: { _id: string; name: string; email?: string; role?: string } | null;
  reason: ReportReason;
  description: string;
  priority: ReportPriority;
  status: ReportStatus;
  resolutionAction: ResolutionAction;
  resolutionNote: string;
  reviewedBy?: { _id: string; name: string; email?: string } | null;
  reviewedAt?: string | null;
  history: ReportHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface ReportListResult {
  reports: ContentReport[];
  summary: {
    total: number;
    open: number;
    underReview: number;
    resolved: number;
    dismissed: number;
  };
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const getAdminReports = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: ReportStatus;
  targetType?: ReportTargetType;
  priority?: ReportPriority;
  reason?: ReportReason;
}): Promise<ReportListResult> => {
  const response = await api.get<ApiResponse<ReportListResult>>("/reports", { params });
  return response.data.data;
};

export const getAdminReportById = async (
  reportId: string
): Promise<{ report: ContentReport; targetPreview: Record<string, unknown> | null }> => {
  const response = await api.get<
    ApiResponse<{ report: ContentReport; targetPreview: Record<string, unknown> | null }>
  >(`/reports/${reportId}`);
  return response.data.data;
};

export const moderateReport = async (
  reportId: string,
  payload: { status: Exclude<ReportStatus, "open">; resolutionAction: ResolutionAction; note?: string }
): Promise<ContentReport> => {
  const response = await api.patch<ApiResponse<{ report: ContentReport }>>(
    `/reports/${reportId}/moderate`,
    payload
  );
  return response.data.data.report;
};
