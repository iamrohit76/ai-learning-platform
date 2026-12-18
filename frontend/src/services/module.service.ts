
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

export default {
  getModulesByCourse,
  getModuleById,
};
