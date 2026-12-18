
import api from "./api";

export interface Course {
  _id: string;
  title: string;
  description: string;
  thumbnail: string;
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  duration: number;
  status: "draft" | "published" | "archived";
  instructor?: {
    _id: string;
    name: string;
    email?: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface CourseApiResponse {
  success: boolean;
  data: Course[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface SingleCourseApiResponse {
  success: boolean;
  data: Course;
}

// GET AVAILABLE PUBLISHED COURSES
export const getAvailableCourses = async (
  page = 1,
  limit = 10
): Promise<CourseApiResponse> => {
  const response = await api.get<CourseApiResponse>(
    "/courses",
    {
      params: { page, limit },
    }
  );

  return response.data;
};

// GET COURSE DETAILS
export const getCourseDetails = async (
  courseId: string
): Promise<SingleCourseApiResponse> => {
  const response = await api.get<SingleCourseApiResponse>(
    `/courses/${courseId}`
  );

  return response.data;
};
