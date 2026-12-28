import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, LoaderCircle, Search } from "lucide-react";
import { getAdminEnrollments, type AdminEnrollment, type EnrollmentStatus } from "../services/adminEnrollments.service";

const PAGE_SIZE = 20;
const date = (value?: string | null) => value ? new Date(value).toLocaleDateString() : "—";
const errorMessage = (reason: unknown) => (reason as { response?: { data?: { message?: string } } }).response?.data?.message || "Enrollments could not be loaded. Please try again.";

export default function AdminEnrollments() {
  const [rows, setRows] = useState<AdminEnrollment[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | EnrollmentStatus>("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await getAdminEnrollments({ page, limit: PAGE_SIZE, search: search.trim() || undefined, status: status || undefined });
      setRows(result.enrollments); setTotal(result.pagination.total); setPages(Math.max(1, result.pagination.totalPages));
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setLoading(false); }
  }, [page, search, status]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), search ? 250 : 0); return () => window.clearTimeout(timer); }, [load, search]);
  const updateSearch = (value: string) => { setSearch(value); setPage(1); };
  const updateStatus = (value: "" | EnrollmentStatus) => { setStatus(value); setPage(1); };

  return <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
    <header><p className="text-sm font-semibold text-indigo-600">Platform management</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Enrollments</h1><p className="mt-2 text-sm text-slate-600">Review enrollment records and lesson completion progress.</p></header>
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17}/><span className="sr-only">Search student or course</span><input value={search} onChange={(event) => updateSearch(event.target.value)} placeholder="Search student, email, or course" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-400"/></label><select aria-label="Filter enrollment status" value={status} onChange={(event) => updateStatus(event.target.value as "" | EnrollmentStatus)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"><option value="">All statuses</option><option value="active">Active</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div>
      <p className="mt-4 text-xs text-slate-500">{total.toLocaleString()} enrollment{total === 1 ? "" : "s"}</p>
      {error ? <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}<button type="button" onClick={() => void load()} className="ml-2 font-semibold underline">Retry</button></div> : <>
        <div className="mt-3 overflow-x-auto">{loading ? <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin"/>Loading enrollments…</div> : <table className="w-full min-w-[860px] text-left text-sm"><thead className="border-y border-slate-100 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-3 font-semibold">Student</th><th className="px-3 py-3 font-semibold">Course</th><th className="px-3 py-3 font-semibold">Instructor</th><th className="px-3 py-3 font-semibold">Status</th><th className="px-3 py-3 font-semibold">Progress</th><th className="px-3 py-3 font-semibold">Enrolled</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map((item) => <tr key={item._id} className="align-top"><td className="px-3 py-4"><p className="font-semibold text-slate-900">{item.student?.name || "Deleted student"}</p><p className="mt-1 text-xs text-slate-500">{item.student?.email || "—"}</p></td><td className="px-3 py-4 font-medium text-slate-800">{item.course?.title || "Deleted course"}</td><td className="px-3 py-4 text-slate-600">{item.course?.instructor?.name || "—"}</td><td className="px-3 py-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">{item.status}</span></td><td className="px-3 py-4">{item.progress.percentage === null ? <span className="text-slate-500">No published lessons</span> : <><p className="font-medium text-slate-800">{item.progress.percentage}%</p><p className="mt-1 text-xs text-slate-500">{item.progress.completedLessons}/{item.progress.totalLessons} lessons</p></>}</td><td className="px-3 py-4 text-slate-600">{date(item.enrolledAt)}</td></tr>)}{!rows.length && <tr><td colSpan={6} className="px-3 py-12 text-center text-sm text-slate-500">No enrollments match these filters.</td></tr>}</tbody></table>}</div>
        <div className="flex items-center justify-between border-t border-slate-100 pt-3"><p className="text-xs text-slate-500">Page {page} of {pages}</p><div className="flex gap-2"><button type="button" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronLeft size={16}/></button><button type="button" aria-label="Next page" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronRight size={16}/></button></div></div>
      </>}
    </section>
  </main>;
}
