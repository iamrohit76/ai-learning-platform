import api from "./api";

export interface InstructorQuizResult {
  quizId: string;
  quizTitle: string;
  courseId: string | null;
  courseTitle: string;
  status: "draft" | "published" | "archived";
  totalAttempts: number;
  completedAttempts: number;
  averagePercentage: number | null;
  passedAttempts: number;
  failedAttempts: number;
}

export interface InstructorAttempt {
  quizId: string;
  quizTitle: string;
  courseTitle: string;
  studentName: string;
  status: string;
  percentage: number;
  obtainedMarks: number;
  totalMarks: number;
  isPassed: boolean;
  submittedAt: string | null;
}

export interface InstructorQuestionPerformance {
  quizId: string;
  quizTitle: string;
  courseTitle: string;
  questionId: string;
  questionText: string;
  answeredAttempts: number;
  correctAnswers: number;
  accuracy: number | null;
}

export interface InstructorOverview {
  courses: {
    total: number;
    published: number;
    draft: number;
    pending: number;
    rejected: number;
    archived: number;
    totalModules: number;
    totalLessons: number;
  };
  enrollments: {
    totalStudents: number;
    totalEnrollments: number;
    active: number;
    completed: number;
  };
  enrollmentTrend: Array<{ date: string; count: number }>;
  recentEnrollments: Array<{
    id: string;
    studentName: string;
    studentEmail: string;
    courseTitle: string;
    status: string;
    enrolledAt: string;
  }>;
  quizzes: {
    total: number;
    published: number;
    draft: number;
    archived: number;
    totalAttempts: number;
    completedAttempts: number;
    averagePercentage: number | null;
    passedAttempts: number;
    failedAttempts: number;
    recentPerformance: InstructorAttempt[];
    results: InstructorQuizResult[];
    questionPerformance: InstructorQuestionPerformance[];
    weakTopics: InstructorQuizResult[];
    studentsNeedingSupport: Array<{
      studentId: string;
      name: string;
      email: string;
      averagePercentage: number;
      attempts: number;
      failedAttempts: number;
    }>;
  };
}

export interface InstructorCourseAnalytics {
  course: { courseId: string; title: string; status: string };
  enrollments: { total: number; active: number; completed: number; inProgress: number };
  progress: { totalLessons: number; completedLessons: number; averageCompletionPercentage: number | null };
  quizzes: {
    total: number;
    published: number;
    draft: number;
    totalAttempts: number;
    completedAttempts: number;
    averagePercentage: number | null;
    passedAttempts: number;
    failedAttempts: number;
    recentPerformance: InstructorAttempt[];
    results: InstructorQuizResult[];
    questionPerformance: InstructorQuestionPerformance[];
  };
}

export interface InstructorStudentProgress {
  enrollmentId: string;
  student: { id: string; name: string; email: string };
  status: "active" | "completed" | "cancelled";
  enrolledAt: string;
  completedAt: string | null;
  completedLessons: number;
  totalLessons: number;
  completionPercentage: number | null;
  lastProgressAt: string | null;
  quizAttempts: number;
  scoredQuizAttempts: number;
  averageQuizPercentage: number | null;
  passedQuizAttempts: number;
  failedQuizAttempts: number;
}

interface ApiResponse<T> { success: boolean; data: T; }
export interface InstructorStudentPage {
  course: { courseId: string; title: string };
  students: InstructorStudentProgress[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export interface InstructorStudentLessonDetails {
  course: { courseId: string; title: string };
  student: { id: string; name: string; email: string };
  enrollment: {
    status: "active" | "completed";
    enrolledAt: string;
    completedAt: string | null;
  };
  summary: {
    completedLessons: number;
    totalLessons: number;
    completionPercentage: number | null;
    lastProgressAt: string | null;
  };
  lessons: Array<{
    lessonId: string;
    title: string;
    duration: number;
    order: number;
    module: { id: string; title: string; order: number } | null;
    isCompleted: boolean;
    completedAt: string | null;
    lastAccessedAt: string | null;
  }>;
}

export const getInstructorOverview = async (): Promise<InstructorOverview> => {
  const response = await api.get<ApiResponse<InstructorOverview>>("/instructor/analytics/overview");
  return response.data.data;
};

export const getInstructorCourseAnalytics = async (courseId: string): Promise<InstructorCourseAnalytics> => {
  const response = await api.get<ApiResponse<InstructorCourseAnalytics>>(`/instructor/analytics/courses/${courseId}`);
  return response.data.data;
};

export const getInstructorCourseStudents = async (courseId: string, params: { page: number; limit: number; status?: string; search?: string }): Promise<InstructorStudentPage> => {
  const response = await api.get<ApiResponse<InstructorStudentPage>>(`/instructor/analytics/courses/${courseId}/students`, { params });
  return response.data.data;
};

export const getInstructorStudentProgress = async (
  courseId: string,
  studentId: string
): Promise<InstructorStudentLessonDetails> => {
  const response = await api.get<ApiResponse<InstructorStudentLessonDetails>>(
    `/instructor/analytics/courses/${courseId}/students/${studentId}`
  );
  return response.data.data;
};
