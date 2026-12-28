import api from "./api";

export type AIReviewStatus = "pending_instructor" | "pending_admin" | "approved" | "rejected";

export interface AIDraftQuestion {
  _id?: string;
  questionText: string;
  questionType: "mcq";
  options: Array<{ text: string }>;
  correctOptionIndex: number;
  marks: number;
  explanation?: string;
  status: "draft" | "approved" | "discarded";
}

export interface AdminAIDraft {
  _id: string;
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  instructor?: { _id: string; name: string; email?: string } | null;
  course?: { _id: string; title: string; category?: string; status?: string } | null;
  material?: { _id: string; title: string; fileName?: string; fileType?: string } | null;
  questions: AIDraftQuestion[];
  questionStats: {
    totalQuestions: number;
    approvedCount: number;
    discardedCount: number;
    draftCount: number;
    instructorCompleted: boolean;
  };
  adminReview: {
    status: AIReviewStatus;
    reviewedBy?: { _id: string; name: string; email?: string } | null;
    reviewedAt?: string | null;
    note: string;
    history: Array<{
      action: string;
      note: string;
      reviewedBy?: { _id: string; name: string; email?: string } | null;
      reviewedAt: string;
    }>;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AdminAIDraftListResult {
  drafts: AdminAIDraft[];
  summary: {
    total: number;
    pendingInstructor: number;
    pendingAdmin: number;
    approved: number;
    rejected: number;
  };
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const getAdminAIDrafts = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: AIReviewStatus;
  difficulty?: "easy" | "medium" | "hard";
  courseId?: string;
  instructorId?: string;
}): Promise<AdminAIDraftListResult> => {
  const response = await api.get<ApiResponse<AdminAIDraftListResult>>("/admin/ai-content", {
    params,
  });
  return response.data.data;
};

export const getAdminAIDraftById = async (draftId: string): Promise<AdminAIDraft> => {
  const response = await api.get<ApiResponse<{ draft: AdminAIDraft }>>(
    `/admin/ai-content/${draftId}`
  );
  return response.data.data.draft;
};

export const reviewAdminAIDraft = async (
  draftId: string,
  payload: { action: "approve" | "reject"; note?: string }
): Promise<AdminAIDraft> => {
  const response = await api.patch<ApiResponse<{ draft: AdminAIDraft }>>(
    `/admin/ai-content/${draftId}/review`,
    payload
  );
  return response.data.data.draft;
};
