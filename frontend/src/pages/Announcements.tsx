import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, BookOpen, ChevronDown, LoaderCircle, Megaphone, RefreshCw } from "lucide-react";
import { getMyEnrollments } from "../services/enrollment.service";
import { getAllCourseAnnouncements, type Announcement } from "../services/announcement.service";

interface CourseAnnouncement extends Announcement { courseId: string; courseTitle: string; }
const date = (value: string | null) => value ? new Date(value).toLocaleString() : "Date unavailable";
const errorText = (reason: unknown) => (reason as { response?: { data?: { message?: string } } }).response?.data?.message || "Announcements could not be loaded. Please try again.";

export default function Announcements() {
  const [items, setItems] = useState<CourseAnnouncement[]>([]);
  const [courseFilter, setCourseFilter] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [partialError, setPartialError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(""); setPartialError(false);
    try {
      const enrollments = await getMyEnrollments();
      const courses = enrollments.filter((enrollment) => ["active", "completed"].includes(enrollment.status) && enrollment.course?._id);
      const results = await Promise.allSettled(courses.map(async ({ course }) => {
        const announcements = await getAllCourseAnnouncements(course._id);
        return announcements.map((announcement) => ({ ...announcement, courseId: course._id, courseTitle: course.title }));
      }));
      const fulfilled = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
      setItems(fulfilled.sort((a, b) => new Date(b.publishedAt || b.createdAt).getTime() - new Date(a.publishedAt || a.createdAt).getTime()));
      setPartialError(results.some((result) => result.status === "rejected"));
    } catch (reason) { setError(errorText(reason)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  const courses = useMemo(() => [...new Map(items.map((item) => [item.courseId, { id: item.courseId, title: item.courseTitle }])).values()], [items]);
  const visible = courseFilter ? items.filter((item) => item.courseId === courseFilter) : items;

  return <section className="mx-auto max-w-5xl space-y-6">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-indigo-600">Course updates</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Announcements</h1><p className="mt-2 text-sm text-slate-600">Published updates from courses you’re enrolled in.</p></div><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={16} className={loading ? "animate-spin" : ""}/>Refresh</button></header>
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h2 className="font-semibold text-slate-900">Latest updates</h2><p className="mt-1 text-xs text-slate-500">{visible.length} announcement{visible.length === 1 ? "" : "s"}</p></div><label className="relative"><span className="sr-only">Filter by course</span><BookOpen size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><select value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-700 sm:min-w-56"><option value="">All enrolled courses</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select><ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"/></label></div>
      {error && <div role="alert" className="m-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{error}<button type="button" onClick={() => void load()} className="ml-auto shrink-0 font-semibold underline">Retry</button></div>}
      {partialError && !error && <p role="status" className="mx-5 mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Some course announcements could not be loaded. Refresh to try again.</p>}
      {loading && <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin"/>Loading announcements…</div>}
      {!loading && !error && !visible.length && <div className="py-16 text-center"><Megaphone size={30} className="mx-auto mb-3 text-indigo-500"/><h3 className="font-semibold text-slate-800">No announcements yet</h3><p className="mt-1 text-sm text-slate-500">Published course updates will appear here.</p></div>}
      {!loading && visible.length > 0 && <div className="divide-y divide-slate-100">{visible.map((item) => <article key={item._id} className="p-5 sm:p-6"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Megaphone size={18}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-bold text-slate-900">{item.title}</h3><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">{item.courseTitle}</span></div><p className={`mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600 ${expandedId === item._id ? "" : "line-clamp-3"}`}>{item.message}</p><div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500"><span>{item.instructor && typeof item.instructor === "object" ? item.instructor.name : "Course instructor"}</span><span aria-hidden="true">·</span><time dateTime={item.publishedAt || item.createdAt}>{date(item.publishedAt || item.createdAt)}</time></div>{item.message.length > 220 && <button type="button" onClick={() => setExpandedId((current) => current === item._id ? null : item._id)} className="mt-3 text-sm font-semibold text-indigo-700 hover:text-indigo-900">{expandedId === item._id ? "Show less" : "Read full announcement"}</button>}</div></div></article>)}</div>}
    </section>
  </section>;
}
