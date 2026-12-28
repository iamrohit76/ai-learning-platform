import api from "./api";

export interface CourseReviewHistoryEntry {
  action: "submitted" | "approved" | "rejected" | "archived" | "restored";
  previousStatus?: string;
  newStatus: string;
  reason?: string;
  reviewedBy?: { _id: string; name: string; email?: string } | null;
  reviewedAt: string;
}

export interface Course {
  _id: string;
  title: string;
  description: string;
  shortDescription?: string;
  thumbnail: string;
  learningObjectives?: string[];
  prerequisites?: string[];
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  duration: number;
  status: "draft" | "pending" | "published" | "rejected" | "archived";
  review?: {
    submittedAt?: string | null;
    reviewedAt?: string | null;
    reviewedBy?: { _id: string; name: string; email?: string } | string | null;
    rejectionReason?: string;
    history?: CourseReviewHistoryEntry[];
  };
  stats?: {
    modules: number;
    lessons: number;
    enrollments: number;
    activeEnrollments: number;
    completedEnrollments: number;
  };
  popularity?: number;
  instructor?: {
    _id: string;
    name: string;
    email?: string;
    accountStatus?: string;
    profile?: { avatar?: string; bio?: string };
    createdAt?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AdminCourseOverview {
  course: Course;
  modules: Array<{
    _id: string;
    title: string;
    description?: string;
    order: number;
    isPublished: boolean;
    lessons: Array<{
      _id: string;
      title: string;
      description?: string;
      duration: number;
      order: number;
      isPublished: boolean;
      videoUrl?: string;
    }>;
  }>;
  stats: {
    modules: number;
    lessons: number;
    materials: number;
    quizzes: number;
    enrollments: {
      total: number;
      active: number;
      completed: number;
      cancelled: number;
    };
  };
}

export interface PublishedCurriculum {
  course: { _id: string; title: string };
  modules: Array<{
    _id: string;
    title: string;
    description?: string;
    order: number;
    lessons: Array<{
      _id: string;
      title: string;
      description?: string;
      duration: number;
      order: number;
    }>;
  }>;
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
  message?: string;
}

export interface CourseInput {
  title: string;
  description: string;
  shortDescription?: string;
  learningObjectives: string[];
  prerequisites: string[];
  category: string;
  difficulty: Course["difficulty"];
  duration: number;
  thumbnail: string;
}

// GET AVAILABLE COURSES
export const getAvailableCourses = async (
  page = 1,
  limit = 10,
  filters: {
    status?: Course["status"];
    category?: string;
    difficulty?: Course["difficulty"];
    search?: string;
    instructor?: string;
    sort?: "newest" | "oldest" | "title_asc" | "title_desc";
  } = {}
): Promise<CourseApiResponse> => {
  const response = await api.get<CourseApiResponse>("/courses", {
    params: { page, limit, ...filters },
  });

  return response.data;
};

// GET COURSE DETAILS
export const getCourseDetails = async (courseId: string): Promise<SingleCourseApiResponse> => {
  const response = await api.get<SingleCourseApiResponse>(`/courses/${courseId}`);
  return response.data;
};

export const getPublishedCourseCurriculum = async (courseId: string): Promise<PublishedCurriculum> => {
  const response = await api.get<{ success: boolean; data: PublishedCurriculum }>(
    `/courses/${courseId}/curriculum`
  );
  return response.data.data;
};

// GET COURSE OVERVIEW (MODULES, LESSONS, STATS, REVIEW HISTORY - INSTRUCTOR/ADMIN)
export const getCourseOverview = async (courseId: string): Promise<AdminCourseOverview> => {
  const response = await api.get<{ success: boolean; data: AdminCourseOverview }>(
    `/courses/${courseId}/overview`
  );
  return response.data.data;
};

// SUBMIT COURSE FOR ADMIN APPROVAL (INSTRUCTOR)
export const submitCourseForApproval = async (courseId: string): Promise<Course> => {
  return updateCourse(courseId, { status: "pending" });
};

// GET ADMIN COURSE OVERVIEW (MODULES, LESSONS, STATS, REVIEW HISTORY)
export const getAdminCourseOverview = async (courseId: string): Promise<AdminCourseOverview> => {
  const response = await api.get<{ success: boolean; data: AdminCourseOverview }>(
    `/courses/${courseId}/admin-overview`
  );
  return response.data.data;
};

// ADMIN COURSE REVIEW (APPROVE / REJECT / ARCHIVE / RESTORE)
export const reviewCourse = async (
  courseId: string,
  payload: { action: "approve" | "reject" | "archive" | "restore"; reason?: string }
): Promise<Course> => {
  const response = await api.patch<SingleCourseApiResponse>(
    `/courses/${courseId}/review`,
    payload
  );
  return response.data.data;
};

// CREATE AN INSTRUCTOR COURSE
export const createCourse = async (course: CourseInput): Promise<Course> => {
  const response = await api.post<SingleCourseApiResponse>("/courses", course);
  return response.data.data;
};

export const uploadCourseThumbnail = async (
  courseId: string,
  image: File
): Promise<Course> => {
  const body = new FormData();
  body.append("image", image);
  const response = await api.post<SingleCourseApiResponse>(
    `/courses/${courseId}/thumbnail`,
    body,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data;
};

// UPDATE A COURSE
export const updateCourse = async (
  courseId: string,
  course: Partial<CourseInput> & { status?: Course["status"]; rejectionReason?: string }
): Promise<Course> => {
  const response = await api.patch<SingleCourseApiResponse>(`/courses/${courseId}`, course);
  return response.data.data;
};

// DELETE AN EMPTY COURSE (the API rejects courses with dependent records)
export const deleteCourse = async (courseId: string): Promise<void> => {
  await api.delete(`/courses/${courseId}`);
};
