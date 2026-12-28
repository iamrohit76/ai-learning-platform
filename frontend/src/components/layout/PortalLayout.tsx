import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Activity, Bell, BookOpen, ClipboardList, FileText, GraduationCap, LayoutDashboard, Layers3, LogOut, Megaphone, Menu, ShieldCheck, Sparkles, Users, UserRound, UserRoundCheck, X } from "lucide-react";
import { disconnectSocket } from "../../services/socket.service";
import { logoutUser } from "../../services/auth.service";
import { clearAuthStorage } from "../../services/authStorage";
import { NotificationsProvider } from "../../hooks/useNotifications";
import NotificationDropdown from "../NotificationDropdown";
import NotificationToast from "../NotificationToast";

type PortalRole = "admin" | "instructor";
const adminLinks = [
  ["Overview", "/admin/dashboard", LayoutDashboard], ["Students", "/admin/students", Users],
  ["Instructors", "/admin/instructors", GraduationCap], ["Courses", "/admin/courses", BookOpen],
  ["Enrollments", "/admin/enrollments", UserRoundCheck], ["Quiz monitoring", "/admin/quizzes", ClipboardList],
  ["Announcements", "/admin/announcements", Megaphone], ["Notifications", "/admin/notifications", Bell], ["Profile", "/admin/profile", UserRound],
] as const;
const instructorLinks = [
  ["Overview", "/instructor/dashboard", LayoutDashboard], ["My courses", "/instructor/courses", BookOpen],
  ["Modules & lessons", "/instructor/content", Layers3],
  ["Materials", "/instructor/materials", FileText],
  ["Quizzes", "/instructor/quizzes", ClipboardList],
  ["AI Question Drafts", "/instructor/ai-drafts", Sparkles],
  ["Students & progress", "/instructor/students", Users],
  ["Announcements", "/instructor/announcements", Megaphone], ["Notifications", "/instructor/notifications", Activity],
  ["Profile", "/instructor/profile", UserRound],
] as const;

export default function PortalLayout({ role }: { role: PortalRole }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const name = role === "admin" ? "Administration" : "Instructor Studio";
  const links = role === "admin" ? adminLinks : instructorLinks;
  const logout = () => {
    void logoutUser();
    disconnectSocket();
    clearAuthStorage();
    window.dispatchEvent(new Event("auth-change"));
    navigate("/login", { replace: true });
  };

  return <NotificationsProvider><div className="min-h-screen bg-slate-50 lg:flex">
    {open && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={() => setOpen(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex h-20 items-center justify-between border-b border-slate-100 px-5"><div className="flex items-center gap-3"><div className={`grid h-10 w-10 place-items-center rounded-xl text-white ${role === "admin" ? "bg-slate-900" : "bg-indigo-600"}`}>{role === "admin" ? <ShieldCheck size={22}/> : <GraduationCap size={22}/>}</div><div><p className="font-bold text-slate-900">LearnSphere</p><p className="text-xs text-slate-500">{name}</p></div></div><button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={20}/></button></div>
      <nav className="flex-1 space-y-1 p-4">{links.map(([label, to, Icon]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"}`}><Icon size={18}/>{label}</NavLink>)}</nav>
      <button onClick={logout} className="m-4 flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"><LogOut size={18}/>Sign out</button>
    </aside>
    <div className="min-w-0 flex-1"><header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-7"><div className="flex items-center gap-3"><button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu size={20}/></button><div><p className="text-sm font-bold text-slate-900">{name}</p><p className="hidden text-xs text-slate-500 sm:block">{role === "admin" ? "Platform operations and oversight" : "Courses, learners, and teaching tools"}</p></div></div><NotificationDropdown/></header><main className="p-4 sm:p-6 lg:p-8"><Outlet/></main><NotificationToast/></div>
  </div></NotificationsProvider>;
}
