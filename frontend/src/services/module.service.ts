
import api from "./api";

export interface CourseModule {
  _id: string;
  title: string;
  description?: string;
  course: string | {
    _id: string;
    title: string;
  };
  order: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface ModuleResponse {
  success: boolean;
  message?: string;
  count?: number;
  data: CourseModule | CourseModule[];
}

// GET ALL MODULES OF A COURSE
export const getModulesByCourse = async (
  courseId: string
): Promise<CourseModule[]> => {
  const response = await api.get<ModuleResponse>(
    `/modules/courses/${courseId}`
  );

  return Array.isArray(response.data.data)
    ? response.data.data
    : [];
};

// GET MODULE BY ID
export const getModuleById = async (
  moduleId: string
): Promise<CourseModule> => {
  const response = await api.get<ModuleResponse>(
    `/modules/${moduleId}`
  );

  if (Array.isArray(response.data.data)) {
    throw new Error("Invalid module response.");
  }

  return response.data.data;
};

export const createModule = async (courseId: string, input: { title: string; description: string; order: number; isPublished?: boolean }): Promise<CourseModule> => {
  const response = await api.post<ModuleResponse>(`/modules/courses/${courseId}`, input);
  if (Array.isArray(response.data.data)) throw new Error("Invalid module response.");
  return response.data.data;
};

export const updateModule = async (moduleId: string, input: Partial<{ title: string; description: string; order: number; isPublished: boolean }>): Promise<CourseModule> => {
  const response = await api.patch<ModuleResponse>(`/modules/${moduleId}`, input);
  if (Array.isArray(response.data.data)) throw new Error("Invalid module response.");
  return response.data.data;
};

export const deleteModule = async (moduleId: string): Promise<void> => { await api.delete(`/modules/${moduleId}`); };

export default {
  getModulesByCourse,
  getModuleById,
  createModule,
  updateModule,
  deleteModule,
};
