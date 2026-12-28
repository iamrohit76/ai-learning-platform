import api from "./api";

export interface StudentAIAnalytics {
  quizAnalytics: {
    totalAttempts: number;
    passedAttempts: number;
    failedAttempts: number;
    averagePercentage: number;
    recentPerformance: Array<{
      attemptId?: string;
      quizId: string | null;
      quizTitle: string;
      courseTitle: string;
      percentage: number;
      obtainedMarks: number;
      totalMarks: number;
      isPassed: boolean;
      status: string;
      submittedAt: string;
    }>;
  };
  topicAnalytics: {
    topicPerformance: Array<{
      topic: string;
      attemptedQuestions: number;
      correctAnswers: number;
      incorrectAnswers: number;
      obtainedMarks: number;
      totalMarks: number;
      accuracy: number;
    }>;
    weakTopics: Array<{
      topic: string;
      attemptedQuestions: number;
      correctAnswers: number;
      incorrectAnswers: number;
      obtainedMarks: number;
      totalMarks: number;
      accuracy: number;
    }>;
  };
  courseAnalytics: Array<{
    courseId: string;
    courseTitle: string;
    totalLessons: number;
    completedLessons: number;
    remainingLessons: number;
    completionPercentage: number;
  }>;
  aiRecommendations: string;
}

interface AnalyticsResponse {
  success: boolean;
  message: string;
  data: StudentAIAnalytics;
}

export const getStudentAIAnalytics = async (): Promise<StudentAIAnalytics> => {
  const response = await api.get<AnalyticsResponse>("/ai/analytics");
  return response.data.data;
};
