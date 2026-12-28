import api from "./api";
import type { Course } from "./course.service";

export interface CourseSearchResult extends Course { type: "course"; }
export interface CourseSearchResponse {
  results: CourseSearchResult[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  filters: { categories: string[] };
}
export interface ModuleSearchResult {
  _id: string; title: string; description: string; order: number; createdAt: string;
  type: "module"; course: { _id: string; title: string } | null;
}
export interface LessonSearchResult {
  _id: string; title: string; description: string; duration: number; order: number; createdAt: string;
  type: "lesson"; module: { _id: string; title: string } | null; course: { _id: string; title: string } | null;
}
export type SearchResult = CourseSearchResult | ModuleSearchResult | LessonSearchResult;
export interface ResourceSearchResponse<T extends SearchResult> {
  results: T[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  filters: { categories: string[] };
}

export async function searchCourses(params: {
  q?: string;
  page?: number;
  limit?: number;
  category?: string;
  difficulty?: Course["difficulty"];
  status?: Course["status"];
  sort?: "newest" | "oldest" | "title" | "popular";
}): Promise<CourseSearchResponse> {
  const response = await api.get<{ success: boolean; data: CourseSearchResponse }>("/search", { params: { type: "course", ...params } });
  return response.data.data;
}

async function searchResources<T extends SearchResult>(type: "module" | "lesson", params: { q: string; page?: number; limit?: number }): Promise<ResourceSearchResponse<T>> {
  const response = await api.get<{ success: boolean; data: ResourceSearchResponse<T> }>("/search", { params: { type, ...params } });
  return response.data.data;
}

export const searchModules = (params: { q: string; page?: number; limit?: number }) => searchResources<ModuleSearchResult>("module", params);
export const searchLessons = (params: { q: string; page?: number; limit?: number }) => searchResources<LessonSearchResult>("lesson", params);
