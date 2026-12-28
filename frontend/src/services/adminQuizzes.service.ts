import api from "./api";

export interface AdminQuizRow {
  _id: string;
  title: string;
  description?: string;
  status: "draft" | "published" | "archived";
  duration: number;
  totalMarks: number;
  passingMarks: number;
  totalQuestions: number;
  course?: { _id: string; title: string; category: string; status: string } | null;
  instructor?: { _id: string; name: string; email?: string } | null;
  stats: {
    totalAttempts: number;
    inProgressAttempts: number;
    completedAttempts: number;
    passedAttempts: number;
    failedAttempts: number;
    passPercentage: number | null;
    averagePercentage: number | null;
    lastAttemptAt: string | null;
  };
  createdAt: string;
}

export interface AdminQuizListResult {
  quizzes: AdminQuizRow[];
  summary: {
    totalQuizzes: number;
    publishedQuizzes: number;
    draftQuizzes: number;
    totalAttempts: number;
    completedAttempts: number;
    overallPassPercentage: number | null;
    averageScore: number | null;
  };
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export interface AdminQuizDetail {
  quiz: {
    _id: string;
    title: string;
    description?: string;
    status: string;
    duration: number;
    totalMarks: number;
    passingMarks: number;
    course?: { _id: string; title: string; category: string } | null;
    instructor?: { _id: string; name: string; email?: string } | null;
    createdAt: string;
  };
  questions: Array<{
    _id: string;
    questionText: string;
    questionType: string;
    options: Array<{ text: string }>;
    correctOptionIndex?: number;
    correctOptionIndices?: number[];
    marks: number;
    topic?: string;
    order: number;
  }>;
  stats: {
    totalAttempts: number;
    completedAttempts: number;
    inProgressAttempts: number;
    passedAttempts: number;
    failedAttempts: number;
    passPercentage: number | null;
    averagePercentage: number | null;
    highestPercentage: number | null;
    lowestPercentage: number | null;
  };
  scoreDistribution: Array<{ range: string; count: number }>;
  recentAttempts: Array<{
    _id: string;
    student?: { _id: string; name: string; email?: string } | null;
    status: string;
    obtainedMarks: number;
    totalMarks: number;
    percentage: number;
    isPassed: boolean;
    startedAt: string;
    submittedAt?: string | null;
  }>;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const getAdminQuizzes = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: "draft" | "published" | "archived";
  courseId?: string;
  instructorId?: string;
}): Promise<AdminQuizListResult> => {
  const response = await api.get<ApiResponse<AdminQuizListResult>>("/admin/quizzes", { params });
  return response.data.data;
};

export const getAdminQuizDetail = async (quizId: string): Promise<AdminQuizDetail> => {
  const response = await api.get<ApiResponse<AdminQuizDetail>>(`/admin/quizzes/${quizId}`);
  return response.data.data;
};
