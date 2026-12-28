import api from "./api";
import type {
  CreateStudyPlanInput, CreateStudyTaskInput, StudyPlan, StudyPlanDetail, StudyPlanList,
  StudyPlannerAnalytics, StudySession, StudySessionList, StudyTask, StudyTaskList,
  StudyListQuery, UpdateStudyPlanInput, UpdateStudyTaskInput,
} from "./studyPlanner.types";

interface ApiResponse<T> { success: boolean; message?: string; data: T; }

export const createStudyPlan = async (input: CreateStudyPlanInput): Promise<StudyPlan> =>
  (await api.post<ApiResponse<{ plan: StudyPlan }>>("/study-planner/plans", input)).data.data.plan;
export const getStudyPlans = async (query: Pick<StudyListQuery, "page" | "limit" | "status"> = {}): Promise<StudyPlanList> =>
  (await api.get<ApiResponse<StudyPlanList>>("/study-planner/plans", { params: query })).data.data;
export const getStudyPlan = async (planId: string): Promise<StudyPlanDetail> =>
  (await api.get<ApiResponse<StudyPlanDetail>>(`/study-planner/plans/${planId}`)).data.data;
export const updateStudyPlan = async (planId: string, input: UpdateStudyPlanInput): Promise<StudyPlan> =>
  (await api.patch<ApiResponse<{ plan: StudyPlan }>>(`/study-planner/plans/${planId}`, input)).data.data.plan;
export const createStudyTask = async (planId: string, input: CreateStudyTaskInput): Promise<StudyTask> =>
  (await api.post<ApiResponse<{ task: StudyTask }>>(`/study-planner/plans/${planId}/tasks`, input)).data.data.task;
export const getStudyTasks = async (query: StudyListQuery = {}): Promise<StudyTaskList> =>
  (await api.get<ApiResponse<StudyTaskList>>("/study-planner/tasks", { params: query })).data.data;
export const updateStudyTask = async (taskId: string, input: UpdateStudyTaskInput): Promise<StudyTask> =>
  (await api.patch<ApiResponse<{ task: StudyTask }>>(`/study-planner/tasks/${taskId}`, input)).data.data.task;
export const deleteStudyTask = async (taskId: string): Promise<void> => { await api.delete(`/study-planner/tasks/${taskId}`); };
export const startStudySession = async (input: { planId?: string; taskId?: string; courseId?: string }): Promise<StudySession> =>
  (await api.post<ApiResponse<{ session: StudySession }>>("/study-planner/sessions", input)).data.data.session;
export const startTaskStudySession = (task: StudyTask, plans: StudyPlan[]): Promise<StudySession> => {
  const planId = typeof task.plan === "string" ? task.plan : task.plan._id;
  const plan = plans.find((item) => item._id === planId);
  const courseId = typeof task.course === "string" ? task.course : task.course?._id || (plan?.course ? (typeof plan.course === "string" ? plan.course : plan.course._id) : undefined);
  return startStudySession({ planId, taskId: task._id, courseId }).then((session) => ({
    ...session,
    plan: plan ? { _id: plan._id, title: plan.title, timeZone: plan.timeZone } : planId,
    task: { _id: task._id, title: task.title },
    course: typeof task.course === "object" && task.course ? task.course : plan && typeof plan.course === "object" ? plan.course : courseId || null,
  }));
};
export const completeStudySession = async (sessionId: string): Promise<StudySession> =>
  (await api.post<ApiResponse<{ session: StudySession }>>(`/study-planner/sessions/${sessionId}/complete`)).data.data.session;
export const getStudySessions = async (query: StudyListQuery = {}): Promise<StudySessionList> =>
  (await api.get<ApiResponse<StudySessionList>>("/study-planner/sessions", { params: query })).data.data;
export const getStudyPlannerAnalytics = async (): Promise<StudyPlannerAnalytics> =>
  (await api.get<ApiResponse<StudyPlannerAnalytics>>("/study-planner/analytics")).data.data;
