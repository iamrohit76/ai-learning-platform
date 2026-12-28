import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, LoaderCircle, Trophy } from "lucide-react";
import { getMyEnrollments, type Enrollment } from "../services/enrollment.service";
import { getCourseLeaderboard, getGlobalLeaderboard, type LeaderboardPage } from "../services/studentPortal.service";

const myId = () => {
  try { return JSON.parse(sessionStorage.getItem("user") || "{}").id as string | undefined; }
  catch { return undefined; }
};

export default function StudentLeaderboard() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courseId, setCourseId] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LeaderboardPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getMyEnrollments().then((items) => {
      if (active) setEnrollments(items.filter((item) => ["active", "completed"].includes(item.status) && Boolean(item.course?._id)));
    }).catch((reason: unknown) => {
      if (active) setError((reason as { response?: { data?: { message?: string } } }).response?.data?.message || "Your enrolled courses could not be loaded.");
    });
    return () => { active = false; };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(courseId ? await getCourseLeaderboard(courseId, page) : await getGlobalLeaderboard(page));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Leaderboard could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [courseId, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const currentStudentId = myId();
  const totalPages = Math.max(1, data?.pagination.totalPages || 1);

  return <div className="mx-auto max-w-5xl space-y-6">
    <header><p className="flex items-center gap-2 text-sm font-semibold text-indigo-600"><Trophy size={16}/>Learning community</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Leaderboard</h1><p className="mt-2 text-slate-600">Compare earned XP and points with other learners.</p></header>
    <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"><div><h2 className="font-bold text-slate-900">Rankings</h2><p className="mt-1 text-sm text-slate-500">Course rankings are available only for courses you’re enrolled in.</p></div><label className="text-sm font-medium text-slate-600">Scope<select value={courseId} onChange={(event) => { setCourseId(event.target.value); setPage(1); }} className="mt-1 block w-full min-w-52 rounded-xl border border-slate-200 bg-white px-3 py-2.5"><option value="">Global leaderboard</option>{enrollments.map((item) => <option key={item._id} value={item.course._id}>{item.course.title}</option>)}</select></label></section>
    {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><AlertCircle size={18} className="mt-0.5 shrink-0"/>{error}</div>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {loading && <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin text-indigo-600"/>Loading rankings…</div>}
      {!loading && data && data.leaderboard.length === 0 && <p className="p-10 text-center text-sm text-slate-500">No learners have earned points in this ranking yet.</p>}
      {!loading && data && data.leaderboard.length > 0 && <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Rank</th><th className="px-5 py-3">Learner</th><th className="px-5 py-3">Level</th><th className="px-5 py-3">XP</th><th className="px-5 py-3">Points</th></tr></thead><tbody className="divide-y divide-slate-100">{data.leaderboard.map((entry) => <tr key={entry.studentId} className={entry.studentId === currentStudentId ? "bg-indigo-50/70" : ""}><td className="px-5 py-4 font-bold text-indigo-700">#{entry.rank}</td><td className="px-5 py-4 font-semibold text-slate-800">{entry.name}{entry.studentId === currentStudentId && <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">You</span>}</td><td className="px-5 py-4 text-slate-600">{entry.level}</td><td className="px-5 py-4 font-semibold text-slate-800">{entry.totalXP.toLocaleString()}</td><td className="px-5 py-4 text-slate-600">{entry.totalPoints.toLocaleString()}</td></tr>)}</tbody></table></div>}
      {!loading && data && data.pagination.totalPages > 1 && <footer className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><span className="text-xs text-slate-500">Page {page} of {totalPages}</span><div className="flex gap-2"><button type="button" aria-label="Previous leaderboard page" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronLeft size={16}/></button><button type="button" aria-label="Next leaderboard page" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronRight size={16}/></button></div></footer>}
    </section>
  </div>;
}
