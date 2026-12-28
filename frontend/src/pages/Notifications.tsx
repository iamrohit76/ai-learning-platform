import { useState } from "react";
import { Bell, BookOpen, CheckCheck, CircleHelp, LoaderCircle, Megaphone, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../hooks/useNotifications";

const iconFor = (type: string) => {
  if (type === "course") return BookOpen;
  if (type === "quiz") return CircleHelp;
  if (type === "announcement") return Megaphone;
  return Bell;
};

export default function Notifications() {
  const navigate = useNavigate();
  const { notifications, unreadCount, loading, error, hasMore, markingAll, deletingId, loadMore, markAsRead, markAllAsRead, deleteNotification, refreshNotifications } = useNotifications();
  const [busyId, setBusyId] = useState<string | null>(null);

  const openNotification = async (item: (typeof notifications)[number]) => {
    let role: string | undefined;
    try { role = JSON.parse(sessionStorage.getItem("user") || "{}").role as string | undefined; } catch { role = undefined; }
    if (item.relatedId && item.relatedModel === "Course") {
      if (!item.isRead) await markAsRead(item._id);
      navigate(role === "student" ? `/student/learn/${item.relatedId}` : role === "instructor" ? `/instructor/courses/${item.relatedId}` : "/admin/courses");
    } else if (item.relatedId && item.relatedModel === "Quiz") {
      if (!item.isRead) await markAsRead(item._id);
      navigate(role === "student" ? `/student/quizzes/${item.relatedId}` : role === "instructor" ? `/instructor/quizzes/${item.relatedId}` : "/admin/quizzes");
    }
  };

  const handleMarkRead = async (id: string) => {
    setBusyId(id);
    await markAsRead(id);
    setBusyId(null);
  };

  return <section className="mx-auto max-w-5xl space-y-6">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="text-sm font-semibold text-indigo-600">Stay up to date</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Notifications</h1><p className="mt-2 text-sm text-slate-600">Your recent platform updates and learning activity.</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void refreshNotifications()} disabled={loading} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Refresh</button>
        {unreadCount > 0 && <button type="button" onClick={() => void markAllAsRead()} disabled={markingAll} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"><CheckCheck size={16}/>{markingAll ? "Updating…" : "Mark all read"}</button>}
      </div>
    </header>
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="font-semibold text-slate-900">History</h2><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{unreadCount} unread</span></div>
      {error && <div role="alert" className="mx-5 mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {loading && notifications.length === 0 && <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin"/>Loading notifications…</div>}
      {!loading && notifications.length === 0 && !error && <div className="py-16 text-center"><Bell size={30} className="mx-auto mb-3 text-indigo-500"/><h3 className="font-semibold text-slate-800">You’re all caught up</h3><p className="mt-1 text-sm text-slate-500">New notifications will appear here.</p></div>}
      {notifications.length > 0 && <div className="divide-y divide-slate-100">{notifications.map((item) => {
        const Icon = iconFor(item.type);
        const canNavigate = Boolean(item.relatedId && ["Course", "Quiz"].includes(item.relatedModel || ""));
        return <article key={item._id} className={`flex gap-3 p-4 sm:p-5 ${item.isRead ? "bg-white" : "bg-indigo-50/50"}`}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Icon size={19}/></div>
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{item.title}</h3><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500">{item.type}</span>{!item.isRead && <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">New</span>}</div><p className="mt-1 text-sm leading-6 text-slate-600">{item.message}</p><p className="mt-2 text-xs text-slate-400">{new Date(item.createdAt).toLocaleString()}</p><div className="mt-3 flex flex-wrap gap-2">{canNavigate && <button type="button" onClick={() => void openNotification(item)} className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">Open related item</button>}{!item.isRead && <button type="button" disabled={busyId === item._id} onClick={() => void handleMarkRead(item._id)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{busyId === item._id ? "Updating…" : "Mark read"}</button>}<button type="button" disabled={deletingId !== null} onClick={() => void deleteNotification(item._id)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"><Trash2 size={13}/>{deletingId === item._id ? "Deleting…" : "Delete"}</button></div></div>
        </article>;
      })}</div>}
      {hasMore && <div className="border-t border-slate-100 p-4 text-center"><button type="button" disabled={loading} onClick={() => void loadMore()} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{loading ? "Loading…" : "Load more"}</button></div>}
    </div>
  </section>;
}
