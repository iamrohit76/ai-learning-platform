import { useEffect, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, FileText, LoaderCircle, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { searchCourses, searchLessons, searchModules, type CourseSearchResult, type LessonSearchResult, type ModuleSearchResult } from "../services/search.service";

type Groups = { courses: CourseSearchResult[]; modules: ModuleSearchResult[]; lessons: LessonSearchResult[]; totals: { courses: number; modules: number; lessons: number }; totalPages: number };
const errorText = (reason: unknown) => (reason as { response?: { data?: { message?: string } } }).response?.data?.message || "Search results could not be loaded. Please try again.";
const getRole = () => { try { return JSON.parse(sessionStorage.getItem("user") || "{}").role as string | undefined; } catch { return undefined; } };

export default function SearchResults() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q")?.trim() || "";
  const parsedPage = Number(params.get("page") || 1);
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const sortParam = params.get("sort");
  const sort = sortParam === "oldest" || sortParam === "title" ? sortParam : "newest";
  const role = getRole();
  const [data, setData] = useState<Groups | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [partialError, setPartialError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (query.length < 2) { setLoading(false); setData(null); return; }
      setLoading(true); setError(""); setPartialError(false);
      void Promise.allSettled([
        searchCourses({ q: query, page, limit: 10, sort }),
        searchModules({ q: query, page, limit: 10 }),
        searchLessons({ q: query, page, limit: 10 }),
      ]).then((responses) => {
        if (!active) return;
        const failed = responses.filter((item) => item.status === "rejected");
        if (failed.length === responses.length) { setError(errorText((failed[0] as PromiseRejectedResult).reason)); return; }
        const courseResponse = responses[0].status === "fulfilled" ? responses[0].value : null;
        const moduleResponse = responses[1].status === "fulfilled" ? responses[1].value : null;
        const lessonResponse = responses[2].status === "fulfilled" ? responses[2].value : null;
        setData({
          courses: courseResponse?.results || [], modules: moduleResponse?.results || [], lessons: lessonResponse?.results || [],
          totals: { courses: courseResponse?.pagination.total || 0, modules: moduleResponse?.pagination.total || 0, lessons: lessonResponse?.pagination.total || 0 },
          totalPages: Math.max(1, courseResponse?.pagination.totalPages || 0, moduleResponse?.pagination.totalPages || 0, lessonResponse?.pagination.totalPages || 0),
        });
        setPartialError(failed.length > 0);
      }).catch((reason: unknown) => { if (active) setError(errorText(reason)); }).finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [page, query, retry, sort]);

  const updateParam = (key: string, value: string) => setParams((current) => { const next = new URLSearchParams(current); if (value) next.set(key, value); else next.delete(key); if (key !== "page") next.delete("page"); return next; });
  const total = data ? data.totals.courses + data.totals.modules + data.totals.lessons : 0;
  const hasResults = Boolean(data && (data.courses.length || data.modules.length || data.lessons.length));

  return <section className="mx-auto max-w-6xl space-y-6">
    <header><p className="flex items-center gap-2 text-sm font-semibold text-indigo-600"><Search size={16}/>Search</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Results for “{query}”</h1><p className="mt-2 text-sm text-slate-600">{query.length < 2 ? "Enter at least 2 characters to search." : loading ? "Searching courses, modules, and lessons…" : `${total} matching resources`}</p></header>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"><p className="text-sm font-semibold text-slate-800">Courses, modules, and lessons</p><label className="text-xs font-medium text-slate-500">Course sort<select value={sort} onChange={(event) => updateParam("sort", event.target.value)} className="ml-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="title">Title A–Z</option></select></label></div>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-2 font-semibold underline">Retry</button></div>}
    {partialError && !error && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Some resource types could not be searched. Other results are still shown.</p>}
    {loading && <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-14 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin"/>Searching…</div>}
    {!loading && !error && query.length >= 2 && !hasResults && <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center"><Search size={32} className="mx-auto text-slate-400"/><h2 className="mt-3 font-semibold text-slate-800">No results found</h2><p className="mt-1 text-sm text-slate-500">Try a different title, description, category, or instructor name.</p></div>}
    {!loading && data && <div className="space-y-7">
      <ResultGroup title="Courses" count={data.totals.courses} items={data.courses.map((item) => <ResultCard key={item._id} title={item.title} description={item.description} courseTitle={item.category} type="course" role={role} href={`/available-courses?q=${encodeURIComponent(item.title)}`} meta={`${item.difficulty} · ${item.duration} minutes${item.instructor?.name ? ` · ${item.instructor.name}` : ""}`}/>)}/>
      <ResultGroup title="Modules" count={data.totals.modules} items={data.modules.map((item) => <ResultCard key={item._id} title={item.title} description={item.description} courseTitle={item.course?.title || "Course unavailable"} type="module" role={role} href={resourcePath(role, item.course?._id)} meta={`Module ${item.order}`}/>)}/>
      <ResultGroup title="Lessons" count={data.totals.lessons} items={data.lessons.map((item) => <ResultCard key={item._id} title={item.title} description={item.description} courseTitle={item.course?.title || "Course unavailable"} type="lesson" role={role} href={resourcePath(role, item.course?._id)} meta={`${item.duration} minutes${item.module?.title ? ` · ${item.module.title}` : ""}`}/>)}/>
    </div>}
    {!loading && !error && data && data.totalPages > 1 && <nav aria-label="Search result pages" className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3"><p className="text-xs text-slate-500">Page {page} of {data.totalPages}</p><div className="flex gap-2"><button type="button" aria-label="Previous result page" disabled={page <= 1} onClick={() => updateParam("page", String(page - 1))} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronLeft size={16}/></button><button type="button" aria-label="Next result page" disabled={page >= data.totalPages} onClick={() => updateParam("page", String(page + 1))} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronRight size={16}/></button></div></nav>}
  </section>;
}

function ResultGroup({ title, count, items }: { title: string; count: number; items: React.ReactNode[] }) {
  if (!count) return null;
  return <section><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">{title}</h2><span className="text-xs text-slate-500">{count} result{count === 1 ? "" : "s"}</span></div><div className="space-y-3">{items}</div></section>;
}

function ResultCard({ title, description, courseTitle, type, role, href, meta }: { title: string; description: string; courseTitle: string; type: string; role?: string; href: string | null; meta: string }) {
  const Icon = type === "course" ? BookOpen : FileText;
  return <article className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Icon size={23}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-900">{title}</h3><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs capitalize text-slate-600">{type}</span></div><p className="mt-1 line-clamp-2 text-sm text-slate-600">{description || ""}</p><p className="mt-1 text-xs text-slate-500">{courseTitle} · {meta}</p></div>{href && <Link to={href} className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">{role === "student" && type !== "course" ? "Open course" : type === "course" ? "Explore course" : "Open course management"}</Link>}</article>;
}

function resourcePath(role: string | undefined, courseId?: string): string | null {
  if (!courseId) return null;
  if (role === "student") return `/courses/${courseId}/learn`;
  if (role === "instructor") return "/instructor/dashboard";
  if (role === "admin") return "/admin/courses";
  return null;
}
