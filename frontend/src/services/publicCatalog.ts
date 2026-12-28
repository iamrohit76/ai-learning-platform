import api from "./api";
import type { Course } from "./course.service";

export type PublicCourse = Pick<Course, "_id" | "title" | "description" | "shortDescription" | "thumbnail" | "category" | "difficulty" | "duration"> & {
  instructor: { name: string } | null;
};
export interface Catalog {
  data: PublicCourse[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}
export interface Overview {
  categories: string[];
  courses: number;
  students: number;
  instructors: number;
  completions: number;
}
export async function fetchCatalog(params: {search:string; category:string; page:number; limit:number}, signal: AbortSignal) {
  return (await api.get<Catalog>("/courses/public/catalog", { params, signal, timeout: 12000 })).data;
}
export async function fetchOverview(signal: AbortSignal) {
  return (await api.get<{ data: Overview }>("/courses/public/overview", { signal, timeout: 12000 })).data.data;
}
