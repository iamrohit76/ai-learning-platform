import api from "./api";

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  courseCount?: number;
  publishedCourseCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryListResult {
  categories: Category[];
  uncatalogedCourseCategories: Array<{ name: string; courseCount: number }>;
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export interface CategoryDetailResult {
  category: Category;
  courses: Array<{
    _id: string;
    title: string;
    status: string;
    difficulty: string;
    duration: number;
    thumbnail?: string;
    instructor?: { _id: string; name: string; email?: string };
    createdAt: string;
  }>;
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const getCategories = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: "true" | "false";
} = {}): Promise<CategoryListResult> => {
  const response = await api.get<ApiResponse<CategoryListResult>>("/categories", { params });
  return response.data.data;
};

export const getCategoryWithCourses = async (id: string, page = 1, limit = 12): Promise<CategoryDetailResult> => {
  const response = await api.get<ApiResponse<CategoryDetailResult>>(`/categories/${id}`, {
    params: { page, limit },
  });
  return response.data.data;
};

export const syncCategoriesFromCourses = async (): Promise<{ createdCount: number }> => {
  const response = await api.post<ApiResponse<{ createdCount: number }>>("/categories/sync");
  return response.data.data;
};

export const createCategory = async (payload: {
  name: string;
  description?: string;
  image?: string;
  isActive?: boolean;
}): Promise<Category> => {
  const response = await api.post<ApiResponse<{ category: Category }>>("/categories", payload);
  return response.data.data.category;
};

export const updateCategory = async (
  id: string,
  payload: { name?: string; description?: string; image?: string; isActive?: boolean }
): Promise<Category> => {
  const response = await api.patch<ApiResponse<{ category: Category }>>(`/categories/${id}`, payload);
  return response.data.data.category;
};

export const uploadCategoryImage = async (id: string, file: File): Promise<Category> => {
  const formData = new FormData();
  formData.append("image", file);
  const response = await api.post<ApiResponse<{ category: Category }>>(
    `/categories/${id}/image`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data.category;
};

export const deleteCategory = async (id: string, reassignTo?: string): Promise<{ deletedId: string; reassignedCourses: number }> => {
  const response = await api.delete<ApiResponse<{ deletedId: string; reassignedCourses: number }>>(
    `/categories/${id}`,
    { params: reassignTo ? { reassignTo } : undefined }
  );
  return response.data.data;
};
