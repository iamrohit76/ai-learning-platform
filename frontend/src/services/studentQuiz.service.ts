import api from "./api";

export interface StudentQuestion {
  _id: string;
  questionText: string;
  questionType: "mcq" | "multiple_select" | "true_false";
  options: { text: string }[];
  marks: number;
  order: number;
}
export interface StudentQuiz {
  _id: string;
  title: string;
  description: string;
  instructions: string;
  course?: { _id: string; title: string } | null;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  maxAttempts: number | null;
  attemptsUsed: number;
  remainingAttempts: number | null;
  activeAttemptId: string | null;
  negativeMarking?: boolean;
  negativeMarksPerWrongAnswer?: number;
  totalQuestions: number;
  startDate?: string | null;
  endDate?: string | null;
}
export type SavedAnswer =
  | { questionId: string; selectedOptionIndex: number; selectedOptionIndices?: never }
  | { questionId: string; selectedOptionIndices: number[]; selectedOptionIndex?: never };
export interface QuizAttemptData {
  attempt: { id: string; status: string; startedAt: string; expiresAt: string };
  quiz: StudentQuiz;
  questions: StudentQuestion[];
  answers: SavedAnswer[];
  isExistingAttempt: boolean;
}
export interface StudentQuizResultData {
  attemptId: string;
  quiz: { id: string; title: string; description?: string; duration?: number };
  result: {
    obtainedMarks: number;
    totalMarks: number;
    passingMarks: number;
    percentage: number;
    isPassed: boolean;
    status: string;
    correctAnswers: number;
    wrongAnswers: number;
    unanswered: number;
    totalQuestions: number;
    attemptNumber: number;
    timeTakenSeconds: number;
    studentName: string;
    questions: Array<{
      questionId: string;
      questionText: string;
      questionType: "mcq" | "multiple_select" | "true_false";
      options: { text: string }[];
      selectedOptionIndex?: number;
      selectedOptionIndices?: number[];
      correctOptionIndex?: number;
      correctOptionIndices?: number[];
      marks: number;
      marksAwarded: number;
      explanation: string;
      isCorrect: boolean;
      isAnswered: boolean;
    }>;
  };
  startedAt: string;
  submittedAt: string;
}
export interface StudentQuizSubmissionData {
  result: {
    attemptId: string;
    status: "evaluated" | "expired" | "submitted";
    submittedAt: string;
    resultAvailable: boolean;
    obtainedMarks?: number;
    totalMarks?: number;
    percentage?: number;
    isPassed?: boolean;
    correctAnswers?: number;
    wrongAnswers?: number;
    unanswered?: number;
    totalQuestions?: number;
  };
}
type ApiResponse<T> = { success: boolean; message: string; data: T };

export const getStudentQuizzes = async (page = 1, limit = 20, quizId?: string) =>
  (await api.get<ApiResponse<{ quizzes: StudentQuiz[]; pagination: { totalPages: number } }>>("/student/quizzes", { params: { page, limit, quizId } })).data;
export const startStudentQuiz = async (quizId: string) =>
  (await api.post<ApiResponse<QuizAttemptData>>(`/student/quizzes/${quizId}/start`)).data;
export const resumeStudentQuiz = async (attemptId: string) =>
  (await api.get<ApiResponse<QuizAttemptData>>(`/student/quizzes/attempts/${attemptId}`)).data;
export const saveStudentAnswer = async (attemptId: string, answer: SavedAnswer) =>
  (await api.put(`/student/quizzes/attempts/${attemptId}/answers`, answer)).data;
export const submitStudentQuiz = async (attemptId: string, answers: SavedAnswer[]) =>
  (await api.post<ApiResponse<StudentQuizSubmissionData>>(`/student/quizzes/attempts/${attemptId}/submit`, { answers })).data;
export const getStudentQuizResult = async (attemptId: string) =>
  (await api.get<ApiResponse<{ result: StudentQuizResultData }>>(`/student/quizzes/attempts/${attemptId}/result`)).data;

export interface StudentQuizHistoryItem {
  _id: string;
  status: "submitted" | "evaluated" | "expired";
  obtainedMarks: number;
  totalMarks: number;
  percentage: number;
  isPassed: boolean;
  startedAt: string;
  submittedAt?: string | null;
  attemptNumber: number;
  quiz?: {
    _id: string;
    title: string;
    duration: number;
    totalMarks: number;
    passingMarks: number;
    showResultImmediately?: boolean;
    course?: { _id: string; title: string } | null;
  } | null;
}

export const getStudentQuizHistory = async (page = 1, limit = 15) =>
  (await api.get<ApiResponse<{ attempts: StudentQuizHistoryItem[]; pagination: { total: number; page: number; totalPages: number } }>>("/student/quizzes/history", { params: { page, limit } })).data;
