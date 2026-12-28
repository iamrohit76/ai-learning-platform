import api from "./api";

export interface LearningMaterial {
  _id: string; title: string; description: string; course: string;
  fileUrl: string; fileName: string; fileType: "pdf" | "docx" | "txt";
  fileSize: number; isPublished: boolean; createdAt: string;
  module?: string | { _id: string; title: string } | null;
  lesson?: string | { _id: string; title: string } | null;
}
export const getCourseMaterials = async (courseId: string): Promise<LearningMaterial[]> => {
  const response = await api.get<{ success: boolean; data: LearningMaterial[] }>(`/materials/course/${courseId}`);
  return response.data.data;
};
export const uploadCourseMaterial = async (input: {
  file: File;
  courseId: string;
  title: string;
  description: string;
  moduleId?: string;
  lessonId?: string;
  isPublished?: boolean;
  onProgress?: (percentage: number) => void;
}) => {
  const form = new FormData();
  form.append("file", input.file);
  form.append("courseId", input.courseId);
  form.append("title", input.title);
  form.append("description", input.description);
  if (input.moduleId) form.append("moduleId", input.moduleId);
  if (input.lessonId) form.append("lessonId", input.lessonId);
  form.append("isPublished", String(input.isPublished ?? false));

  const response = await api.post<{ success: boolean; data: LearningMaterial }>("/materials", form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (event) => {
      if (event.total && input.onProgress) {
        input.onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    },
  });
  return response.data.data;
};
export const updateCourseMaterial = async (
  id: string,
  input: { isPublished: boolean }
): Promise<LearningMaterial> => {
  const response = await api.patch<{ success: boolean; data: LearningMaterial }>(
    `/materials/${id}`,
    input
  );
  return response.data.data;
};
export const deleteCourseMaterial = async (id: string) => { await api.delete(`/materials/${id}`); };
