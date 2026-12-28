
import api from "./api";

export interface CourseCertificate {
  certificateId: string;
  courseTitle: string;
  studentName: string;
  issuedAt: string;
  status: "issued" | "revoked";
}

export interface Enrollment {
  certificate?: CourseCertificate;
  _id: string;
  student: string;
  course: {
    _id: string;
    title: string;
    description?: string;
    shortDescription?: string;
    thumbnail?: string;
    difficulty?: "beginner" | "intermediate" | "advanced";
    category?: string;
    status?: string;
    instructor?: string | { _id: string; name: string };
  };
  status: "active" | "completed" | "cancelled";
  enrolledAt: string;
  completedAt: string | null;
}

interface EnrollmentResponse {
  success: boolean;
  message?: string;
  data: Enrollment | Enrollment[];
  isEnrolled?: boolean;
}

// ENROLL IN A COURSE
export const enrollInCourse = async (courseId: string) => {
  const response = await api.post<EnrollmentResponse>(
    "/enrollments",
    { courseId }
  );

  return response.data;
};

// GET MY ENROLLED COURSES
export const getMyEnrollments = async (): Promise<Enrollment[]> => {
  const response = await api.get<EnrollmentResponse>(
    "/enrollments/my-courses"
  );

  return Array.isArray(response.data.data)
    ? response.data.data
    : [];
};

// CHECK COURSE ENROLLMENT
export const checkCourseEnrollment = async (courseId: string) => {
  const response = await api.get<EnrollmentResponse>(
    `/enrollments/check/${courseId}`
  );

  return response.data;
};
