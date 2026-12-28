import api from "./api";

export interface AIQuestion {
  questionText: string;
  questionType: "mcq";
  options: Array<{ text: string }>;
  correctOptionIndex: number;
  marks: number;
  explanation: string;
  topic?: string;
  order?: number;

  
}

export interface AIConversationListItem {
  _id: string;
  title: string;
  course: string | { _id: string; title: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AIConversationMessage {
  _id: string;
  role: "user" | "assistant";
  content: string;
  material?: string | { id?: string; _id?: string; title: string } | null;
  createdAt: string;
}

export interface AIConversation extends AIConversationListItem {
  student: string;
  messages: AIConversationMessage[];
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const generateLessonSummary = async (lessonId: string) => {
  const response = await api.post<ApiResponse<{ summary: string; source: "video" | "text" }>>(
    `/ai/lessons/${lessonId}/summary`
  );
  return response.data.data;
};

export const generateAISummary = async (text: string, courseTitle?: string) => {
  const response = await api.post<ApiResponse<{ summary: string }>>("/ai/summarize", { text, courseTitle });
  return response.data.data;
};

export const explainAITopic = async (topic: string, content: string) => {
  const response = await api.post<ApiResponse<{ explanation: string }>>("/ai/explain", { topic, content });
  return response.data.data;
};

export const generateAIQuestions = async (input: {
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  numberOfQuestions: number;
  content?: string;
}) => {
  const response = await api.post<ApiResponse<{ questions: AIQuestion[]; totalQuestions: number; source: "local" | "gemini" }>>("/ai/generate-questions", input);
  return response.data.data;
};

export const askCourseQuestion = async (question: string, materialId: string) => {
  const response = await api.post<ApiResponse<{ material: { id: string; title: string }; question: string; answer: string }>>("/ai/ask-course-question", { question, materialId });
  return response.data.data;
};

export const createAIConversation = async (input: { courseId: string; title?: string }) => {
  const response = await api.post<ApiResponse<{ conversation: AIConversation }>>("/ai/conversations", input);
  return response.data.data.conversation;
};

export const getAIConversations = async (page = 1, limit = 50) => {
  const response = await api.get<ApiResponse<{ conversations: AIConversationListItem[]; pagination: { currentPage: number; totalPages: number; totalConversations: number } }>>("/ai/conversations", { params: { page, limit } });
  return response.data.data;
};

export const getAIConversation = async (conversationId: string) => {
  const response = await api.get<ApiResponse<{ conversation: AIConversation }>>(`/ai/conversations/${conversationId}`);
  return response.data.data.conversation;
};

export const archiveAIConversation = async (conversationId: string) => {
  const response = await api.patch<{ success: boolean; message: string }>(`/ai/conversations/${conversationId}/archive`);
  return response.data;
};

export const sendAIConversationMessage = async (conversationId: string, question: string) => {
  const response = await api.post<ApiResponse<{ conversationId: string; material: { id: string; title: string } | null; question: string; answer: string }>>(`/ai/conversations/${conversationId}/messages`, { question });
  return response.data.data;
};

export interface InstructorAIDraftQuestion {
  _id?: string;
  questionText: string;
  questionType: "mcq";
  options: Array<{ text: string }>;
  correctOptionIndex: number;
  marks: number;
  explanation: string;
  status: "draft" | "approved" | "discarded";
}

export interface InstructorAIDraft {
  _id: string;
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  course?: { _id: string; title: string; category?: string } | null;
  material?: { _id: string; title: string; fileName?: string; fileType?: string } | null;
  questions: InstructorAIDraftQuestion[];
  adminReview?: { status: string; note?: string };
  createdAt: string;
}

export const generateAIDraft = async (input: {
  courseId: string;
  materialId?: string;
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  numberOfQuestions: number;
}) => {
  const response = await api.post<ApiResponse<{ draft: InstructorAIDraft }>>("/ai/drafts", input);
  return response.data.data.draft;
};

export const getInstructorAIDrafts = async (page = 1, limit = 15) => {
  const response = await api.get<ApiResponse<{ drafts: InstructorAIDraft[]; pagination: { total: number; page: number; limit: number; totalPages: number } }>>("/ai/drafts", { params: { page, limit } });
  return response.data.data;
};

export const updateInstructorAIDraft = async (draftId: string, questions: InstructorAIDraftQuestion[]) => {
  const response = await api.patch<ApiResponse<{ draft: InstructorAIDraft }>>(`/ai/drafts/${draftId}`, {
    questions: questions.map(q => ({
      _id: q._id,
      questionText: q.questionText,
      questionType: q.questionType,
      options: q.options.map(({ text }) => ({ text })),
      correctOptionIndex: q.correctOptionIndex,
      marks: q.marks,
      explanation: q.explanation,
      status: q.status,
    })),
  });
  return response.data.data.draft;
};

export const deleteInstructorAIDraft = async (draftId: string) => {
  const response = await api.delete<{ success: boolean; message: string }>(`/ai/drafts/${draftId}`);
  return response.data;
};
