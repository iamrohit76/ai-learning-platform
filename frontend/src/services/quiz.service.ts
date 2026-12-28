
import api from "./api";

export interface QuizQuestion {
  _id?: string;
  questionText: string;
  questionType: "mcq" | "multiple_select" | "true_false";
  options: {
    text: string;
  }[];
  correctOptionIndex?: number;
  correctOptionIndices?: number[];
  marks: number;
  explanation?: string;
  order: number;
}

export interface Quiz {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  instructions?: string;
  maxAttempts?: number | null;
  course?: string | { _id: string; title: string } | null;
  instructor?: string;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  rewardXP?: number;
  rewardPoints?: number;
  passBonusXP?: number;
  passBonusPoints?: number;
  highScoreThreshold?: number;
  highScoreBonusXP?: number;
  highScoreBonusPoints?: number;
  status: "draft" | "published" | "archived";
  totalQuestions?: number;
  questions?: QuizQuestion[];
  createdAt?: string;
  updatedAt?: string;
}

export interface QuizPagination {
  currentPage: number;
  limit: number;
  totalQuizzes: number;
  totalPages: number;
}

export interface QuizListResponse {
  success: boolean;
  message: string;
  data: {
    quizzes: Quiz[];
    pagination: QuizPagination;
  };
}

export interface SingleQuizResponse {
  success: boolean;
  message: string;
  data: {
    quiz: Quiz;
  };
}

export interface QuizResponse {
  success: boolean;
  message: string;
  data?: {
    quiz: Quiz;
  };
}

// GET ALL QUIZZES
export const getQuizzes = async (
  page = 1,
  limit = 10,
  filters: { search?: string; status?: "draft" | "published" | "archived"; courseId?: string } = {}
): Promise<QuizListResponse> => {
  const response = await api.get<QuizListResponse>("/quizzes", {
    params: { page, limit, ...filters },
  });

  return response.data;
};

// GET QUIZ BY ID
export const getQuizById = async (
  quizId: string
): Promise<SingleQuizResponse> => {
  const response = await api.get<SingleQuizResponse>(
    `/quizzes/${quizId}`
  );

  return response.data;
};

// CREATE QUIZ
export const createQuiz = async (
  quizData: {
    title: string;
    description?: string;
    instructions?: string;
    maxAttempts?: number | null;
    course?: string | null;
    duration: number;
    passingMarks: number;
    questions: QuizQuestion[];
    startDate?: string | null;
    endDate?: string | null;
    shuffleQuestions?: boolean;
    showResultImmediately?: boolean;
    negativeMarking?: boolean;
    negativeMarksPerWrongAnswer?: number;
    rewardXP?: number;
    rewardPoints?: number;
    passBonusXP?: number;
    passBonusPoints?: number;
    highScoreThreshold?: number;
    highScoreBonusXP?: number;
    highScoreBonusPoints?: number;
  }
): Promise<QuizResponse> => {
  const response = await api.post<QuizResponse>(
    "/quizzes",
    quizData
  );

  return response.data;
};

// UPDATE QUIZ
export const updateQuiz = async (
  quizId: string,
  quizData: Partial<Quiz>
): Promise<QuizResponse> => {
  const response = await api.patch<QuizResponse>(
    `/quizzes/${quizId}`,
    quizData
  );

  return response.data;
};

// UPDATE QUIZ STATUS
export const updateQuizStatus = async (
  quizId: string,
  status: "draft" | "published" | "archived"
): Promise<QuizResponse> => {
  const response = await api.patch<QuizResponse>(
    `/quizzes/${quizId}/status`,
    { status }
  );

  return response.data;
};

// DELETE QUIZ
export const deleteQuiz = async (
  quizId: string
): Promise<QuizResponse> => {
  const response = await api.delete<QuizResponse>(
    `/quizzes/${quizId}`
  );

  return response.data;
};

// ADD APPROVED AI QUESTIONS
export const addApprovedAIQuestions = async (
  quizId: string,
  questions: QuizQuestion[]
): Promise<QuizResponse> => {
  const response = await api.post<QuizResponse>(
    `/quizzes/${quizId}/questions`,
    { questions }
  );

  return response.data;
};
