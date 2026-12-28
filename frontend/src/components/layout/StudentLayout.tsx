import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  ScrollText,
  Library,
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  TrendingUp,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { disconnectSocket } from "../../services/socket.service";
import { logoutUser } from "../../services/auth.service";
import { clearAuthStorage } from "../../services/authStorage";
import { NotificationsProvider } from "../../hooks/useNotifications";
import NotificationDropdown from "../NotificationDropdown";
import NotificationToast from "../NotificationToast";
import GlobalSearchBar from "../GlobalSearchBar";
import { getMyProfile } from "../../services/user.service";

const links: Array<{ label: string; to: string; icon: LucideIcon; badge?: string }> = [
  { label: "Dashboard", to: "/student/dashboard", icon: LayoutDashboard },
  { label: "Explore Courses", to: "/student/courses", icon: Compass },
  { label: "My Courses", to: "/student/my-courses", icon: BookOpen },
  { label: "My Learning", to: "/student/study-planner", icon: Library },
  { label: "Progress & Analytics", to: "/student/progress", icon: TrendingUp },
  { label: "Quizzes & Assessments", to: "/student/quizzes", icon: GraduationCap },
  { label: "AI Assistant", to: "/student/ai-assistant", icon: Sparkles, badge: "NEW" },
  { label: "Achievements", to: "/student/achievements", icon: Award },
  { label: "My Certificates", to: "/student/certificates", icon: ScrollText },
  { label: "Leaderboard", to: "/student/leaderboard", icon: TrendingUp },
  { label: "Notifications", to: "/student/notifications", icon: Bell },
  { label: "Profile & Settings", to: "/student/profile", icon: UserRound },
];

const breadcrumbLabels: Record<string, string> = {
  student: "Student Portal",
  dashboard: "Dashboard",
  courses: "Explore Courses",
  "my-courses": "My Courses",
  learn: "Learning",
  progress: "Progress",
  quizzes: "Quizzes",
  "quiz-attempts": "Quiz Attempt",
  result: "Quiz Result",
  "ai-assistant": "AI Assistant",
  achievements: "Achievements",
  certificates: "My Certificates",
  "study-planner": "My Learning",
  leaderboard: "Leaderboard",
  notifications: "Notifications",
  profile: "Profile & Settings",
  settings: "Profile & Settings",
};

interface StoredUser {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  avatar?: string;
}

function readUser(): StoredUser {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "{}") as StoredUser;
  } catch {
    return {};
  }
}

export default function StudentLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState<StoredUser>(readUser);
  const [profileError, setProfileError] = useState("");
  const [now, setNow] = useState(() => new Date());
  const location = useLocation();
  const navigate = useNavigate();
  const isLearningPage = location.pathname.startsWith("/student/learn/");
  const isAssistantPage = location.pathname === "/student/ai-assistant";
  const isWorkspacePage = isLearningPage || isAssistantPage;

  useEffect(() => {
    const syncUser = () => setUser(readUser());
    window.addEventListener("auth-change", syncUser);
    window.addEventListener("storage", syncUser);
    let active = true;
    void getMyProfile().then((profile) => {
      if (!active) return;
      const nextUser = {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role,
        avatar: profile.profile?.avatar || "",
      };
      setUser(nextUser);
      sessionStorage.setItem("user", JSON.stringify({
        ...readUser(),
        ...nextUser,
        isEmailVerified: profile.isEmailVerified,
      }));
      setProfileError("");
    }).catch(() => {
      if (active) setProfileError("Profile details could not be refreshed.");
    });
    return () => {
      active = false;
      window.removeEventListener("auth-change", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const breadcrumbs = useMemo(
    () => {
      if (location.pathname.startsWith("/student/learn/")) {
        return [
          { label: "Student Portal", path: "/student/dashboard", last: false },
          { label: "My Courses", path: "/student/my-courses", last: false },
          { label: "Learning Workspace", path: location.pathname, last: true },
        ];
      }
      return location.pathname.split("/").filter(Boolean).map((segment, index, parts) => ({
        label:
          breadcrumbLabels[segment] ||
          (/^[0-9a-f]{24}$/i.test(segment) ? "Details" : segment.replace(/-/g, " ")),
        path: `/${parts.slice(0, index + 1).join("/")}`,
        last: index === parts.length - 1,
      }));
    },
    [location.pathname]
  );

  const logout = () => {
    void logoutUser();
    disconnectSocket();
    clearAuthStorage();
    window.dispatchEvent(new Event("auth-change"));
    navigate("/login", { replace: true });
  };

  const initials = (user.name || "Student")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <NotificationsProvider>
      <div className={`min-h-screen bg-slate-50 lg:flex ${isWorkspacePage ? "lg:h-screen lg:min-h-0 lg:overflow-hidden" : ""}`}>
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          />
        )}
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex h-[72px] items-center justify-between border-b border-slate-100 px-5">
            <Link to="/student/dashboard" className="flex items-center gap-3" onClick={() => setSidebarOpen(false)}>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-sm"><Sparkles size={19}/></span>
              <span><span className="block text-sm font-bold tracking-tight text-slate-900">LearnSphere</span><span className="mt-0.5 inline-flex rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">Student Portal</span></span>
            </Link>
            <button type="button" className="rounded-lg p-1.5 text-slate-500 lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><X size={18}/></button>
          </div>
          <nav aria-label="Student navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {links.map(({ label, to, icon: Icon, badge }) => (
              <NavLink key={to} to={to} end aria-current={isLearningPage && to === "/student/my-courses" ? "page" : undefined} onClick={() => setSidebarOpen(false)} className={({ isActive }) => { const active = isActive || (isLearningPage && to === "/student/my-courses"); return `group relative flex min-h-10 items-center gap-3 rounded-xl border px-3 py-2 text-[13px] font-medium transition-all duration-150 ${active ? "border-indigo-100 bg-indigo-50 font-semibold text-indigo-700 shadow-[0_2px_8px_rgba(79,70,229,0.07)]" : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`; }}>
                {({ isActive }) => <>
                  {(isActive || (isLearningPage && to === "/student/my-courses")) && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-indigo-600"/>}
                  <Icon size={17} className={`shrink-0 ${isActive || (isLearningPage && to === "/student/my-courses") ? "text-indigo-600" : "text-slate-500 group-hover:text-slate-700"}`}/>
                  <span className="min-w-0 flex-1">{label}</span>
                  {badge && <span className="rounded-full bg-cyan-50 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-cyan-700 ring-1 ring-cyan-100">{badge}</span>}
                </>}
              </NavLink>
            ))}
          </nav>
          <div className="space-y-2 border-t border-slate-100 p-3.5">
            <Link to="/student/ai-assistant" onClick={() => setSidebarOpen(false)} className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-indigo-50 to-cyan-50 px-3 py-2.5 text-xs font-semibold text-indigo-800 transition hover:from-indigo-100 hover:to-cyan-100">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-indigo-600 shadow-sm"><Sparkles size={16}/></span>
              <span className="min-w-0 flex-1"><span className="block">AI Study Assistant</span><span className="mt-0.5 block text-[10px] font-medium text-slate-500">Get help with your courses</span></span>
              <ChevronRight size={14} className="text-indigo-500"/>
            </Link>
            <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"><LogOut size={17}/>Sign out</button>
            <div className="flex items-center gap-2 px-3 pb-1 text-[10px] font-medium text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-emerald-100"/> {isWorkspacePage || location.pathname === "/student/profile" ? "AI Status: Active" : "Learning portal active"}</div>
          </div>
        </aside>

        <div className={`flex min-w-0 flex-1 flex-col ${isWorkspacePage ? "lg:h-screen lg:min-h-0" : ""}`}>
          <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 shadow-[0_1px_8px_rgba(15,23,42,0.025)] backdrop-blur-md">
            <div className="flex min-h-[72px] items-center gap-3 px-3 sm:px-5 lg:px-7">
              <div className="flex min-w-0 shrink-0 items-center gap-2.5">
                <button type="button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20}/></button>
                <div className="min-w-0">
                  <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-xs sm:flex">
                    {breadcrumbs.map((crumb, index) => <span key={crumb.path} className="flex min-w-0 items-center gap-1.5">
                      {index > 0 && <ChevronRight size={13} className="shrink-0 text-slate-400"/>}
                      {crumb.last ? <span className="max-w-48 truncate font-semibold capitalize text-slate-900">{crumb.label}</span> : <Link to={crumb.path === "/student" ? "/student/dashboard" : crumb.path} className="truncate capitalize text-slate-500 hover:text-indigo-600">{crumb.label}</Link>}
                    </span>)}
                  </nav>
                  <p className="hidden text-xs font-semibold text-slate-700 sm:hidden min-[400px]:block">Student Portal</p>
                  <p className="mt-1 hidden text-[10px] text-slate-400 sm:block">{now.toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</p>
                </div>
              </div>
              <div className="mx-auto min-w-0 max-w-md flex-1">
                <GlobalSearchBar placeholder="Search courses, lessons, AI concepts..." shortcutLabel="⌘K"/>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <NotificationDropdown/>
                <div className="relative">
                  <button type="button" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen} aria-label="Student account menu" className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-left hover:bg-slate-50">
                    <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{user.avatar ? <img src={user.avatar} alt="" className="h-full w-full object-cover"/> : initials}</span>
                    <span className="hidden text-left sm:block"><span className="block max-w-28 truncate text-xs font-semibold text-slate-800">{user.name || "Student"}</span><span className="block text-[10px] text-slate-500">Student</span></span>
                    <ChevronDown size={14} className="hidden text-slate-400 sm:block"/>
                  </button>
                  {profileOpen && <>
                    <button type="button" aria-label="Close account menu" onClick={() => setProfileOpen(false)} className="fixed inset-0 z-40 cursor-default"/>
                    <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                      <div className="border-b border-slate-100 px-3 py-2"><p className="truncate text-xs font-bold text-slate-900">{user.name || "Student"}</p><p className="truncate text-[11px] text-slate-500">{user.email || ""}</p>{profileError && <p role="status" className="mt-1 text-[10px] text-amber-700">{profileError}</p>}</div>
                      <Link to="/student/profile" onClick={() => setProfileOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"><UserRound size={14}/>Profile</Link>
                      <Link to="/student/settings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"><Settings size={14}/>Settings</Link>
                      <button type="button" onClick={logout} className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><LogOut size={14}/>Sign out</button>
                    </div>
                  </>}
                </div>
              </div>
            </div>
          </header>
          <main className={`flex-1 p-4 sm:p-6 lg:p-8 ${isWorkspacePage ? "lg:min-h-0 lg:overflow-hidden lg:p-0" : ""}`}><Outlet/></main>
          <NotificationToast/>
        </div>
      </div>
    </NotificationsProvider>
  );
}
