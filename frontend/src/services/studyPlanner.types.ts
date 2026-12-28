export type StudyPlanStatus = "active" | "completed" | "paused" | "archived";
export type StudyTaskStatus = "pending" | "in_progress" | "completed" | "cancelled";
export type StudySessionStatus = "in_progress" | "completed" | "expired";
export type StudyPriority = "low" | "medium" | "high";

export interface StudyCourseRef { _id: string; title: string; }
export interface StudyLessonRef extends StudyCourseRef { duration?: number; }
export interface StudyPlan {
  _id: string; student: string; title: string; description: string;
  course: string | StudyCourseRef | null; startDate: string; targetDate: string;
  dailyGoalMinutes: number; weeklyGoalMinutes: number; timeZone: string;
  status: StudyPlanStatus; completedAt: string | null; createdAt: string; updatedAt: string;
}
export interface StudyTask {
  _id: string; student: string;
  plan: string | Pick<StudyPlan, "_id" | "title" | "status" | "timeZone">;
  course: string | StudyCourseRef | null; lesson: string | StudyLessonRef | null;
  title: string; description: string; scheduledAt: string; estimatedDurationMinutes: number;
  priority: StudyPriority; status: StudyTaskStatus; completedAt: string | null;
  createdAt: string; updatedAt: string;
}
export interface StudySession {
  _id: string; student: string;
  plan: string | Pick<StudyPlan, "_id" | "title" | "timeZone"> | null;
  task: string | Pick<StudyTask, "_id" | "title"> | null;
  course: string | StudyCourseRef | null; startedAt: string; endedAt: string | null;
  durationSeconds: number | null; status: StudySessionStatus; createdAt: string; updatedAt: string;
}
export interface StudyPlanList { plans: StudyPlan[]; pagination: { total: number; page: number; limit: number; totalPages: number }; }
export interface StudyTaskList { tasks: StudyTask[]; pagination: { total: number; page: number; limit: number; totalPages: number }; }
export interface StudySessionList { sessions: StudySession[]; pagination: { total: number; page: number; limit: number; totalPages: number }; }
export interface StudyPlanDetail { plan: StudyPlan; tasks: StudyTask[]; }
export interface PlanGoalAnalytics {
  planId: string; todayRecordedMinutes: number; weekRecordedMinutes: number;
  dailyGoalMinutes: number; weeklyGoalMinutes: number; completedTasks: number;
  pendingTasks: number; overdueTasks: number;
}
export interface StudyPlannerAnalytics {
  plans: { total: number; active: number; completed: number; paused: number; archived: number };
  tasks: { total: number; completed: number; pending: number; inProgress: number; overdue: number };
  totalRecordedMinutes: number; planGoals: PlanGoalAnalytics[];
}
export interface CreateStudyPlanInput {
  title: string; description?: string; courseId?: string | null; startDate: string;
  targetDate: string; dailyGoalMinutes: number; weeklyGoalMinutes: number; timeZone?: string;
}
export interface UpdateStudyPlanInput {
  title?: string; description?: string; courseId?: string | null; startDate?: string;
  targetDate?: string; dailyGoalMinutes?: number; weeklyGoalMinutes?: number;
  timeZone?: string; status?: StudyPlanStatus;
}
export interface CreateStudyTaskInput {
  title: string; description?: string; courseId?: string | null; lessonId?: string | null;
  scheduledAt: string; estimatedDurationMinutes: number; priority?: StudyPriority;
}
export interface UpdateStudyTaskInput {
  title?: string; description?: string; courseId?: string | null; lessonId?: string | null;
  scheduledAt?: string; estimatedDurationMinutes?: number; priority?: StudyPriority; status?: StudyTaskStatus;
}
export interface StudyListQuery { page?: number; limit?: number; from?: string; to?: string; status?: string; planId?: string; }
