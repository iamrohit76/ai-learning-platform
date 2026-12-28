import { useState } from "react";
import { Bell, BookOpen, CircleHelp, Megaphone, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useNotifications } from "../hooks/useNotifications";

const iconFor = (type: string) => type === "course" ? BookOpen : type === "quiz" ? CircleHelp : type === "announcement" ? Megaphone : Bell;
const notificationPath = (item: { relatedId: string | null; relatedModel: string | null }) => {
  if (!item.relatedId) return null;
  let role: string | undefined;
  try { role = JSON.parse(sessionStorage.getItem("user") || "{}").role as string | undefined; } catch { role = undefined; }
  if (item.relatedModel === "Course") {
    if (role === "student") return `/student/learn/${item.relatedId}`;
    if (role === "instructor") return `/instructor/courses/${item.relatedId}`;
    if (role === "admin") return "/admin/courses";
  }
  if (item.relatedModel === "Quiz") {
    if (role === "student") return `/student/quizzes/${item.relatedId}`;
    if (role === "instructor") return `/instructor/quizzes/${item.relatedId}`;
    if (role === "admin") return "/admin/quizzes";
  }
  return null;
};

export default function NotificationDropdown({ notificationsPath = "/notifications" }: { notificationsPath?: string } = {}) {
  const navigate = useNavigate();
  const { notifications, unreadCount, loading, error, markAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const recent = notifications.slice(0, 5);
  const openItem = async (item: (typeof notifications)[number]) => {
    if (!item.isRead) await markAsRead(item._id);
    const path = notificationPath(item);
    setOpen(false);
    if (path) navigate(path);
  };

  return <div className="relative">
    <button type="button" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"} aria-expanded={open} aria-controls="notification-dropdown-panel" onClick={() => setOpen((value) => !value)} className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-700">
      <Bell size={20}/>{unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
    </button>
    {open && <>
      <button type="button" aria-label="Close notification menu" onClick={() => setOpen(false)} className="fixed inset-0 z-40 cursor-default"/>
      <section id="notification-dropdown-panel" aria-label="Recent notifications" className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-1rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><div><h2 className="text-sm font-bold text-slate-900">Notifications</h2><p className="text-xs text-slate-500">{unreadCount} unread</p></div><button type="button" onClick={() => setOpen(false)} aria-label="Close notifications" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X size={17}/></button></header>
        {loading && !recent.length ? <p className="px-4 py-8 text-center text-sm text-slate-500">Loading notifications…</p> : error && !recent.length ? <p role="alert" className="px-4 py-5 text-sm text-rose-700">{error}</p> : !recent.length ? <div className="px-4 py-8 text-center"><Bell size={22} className="mx-auto mb-2 text-slate-400"/><p className="text-sm text-slate-600">You’re all caught up.</p></div> : <ul className="max-h-[min(24rem,65vh)] divide-y divide-slate-100 overflow-y-auto">{recent.map((item) => { const Icon = iconFor(item.type); return <li key={item._id}><button type="button" onClick={() => void openItem(item)} className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${item.isRead ? "" : "bg-indigo-50/60"}`}><span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"><Icon size={16}/></span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="truncate text-sm font-semibold text-slate-900">{item.title}</span>{!item.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-600"/>}</span><span className="mt-1 line-clamp-2 block text-xs leading-5 text-slate-600">{item.message}</span><span className="mt-1 block text-[11px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</span></span></button></li>; })}</ul>}
        <footer className="border-t border-slate-100 p-2"><Link to={notificationsPath} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-center text-sm font-semibold text-indigo-700 hover:bg-indigo-50">View all notifications</Link></footer>
      </section>
    </>}
  </div>;
}
