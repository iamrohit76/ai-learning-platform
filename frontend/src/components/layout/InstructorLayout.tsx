import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileText,
  GraduationCap,
  Layers3,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Search,
  Settings,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { disconnectSocket } from "../../services/socket.service";
import { logoutUser } from "../../services/auth.service";
import { clearAuthStorage } from "../../services/authStorage";
import { NotificationsProvider } from "../../hooks/useNotifications";
import NotificationDropdown from "../NotificationDropdown";
import NotificationToast from "../NotificationToast";
import { AdminToastProvider } from "../admin/AdminToast";

interface StoredInstructorUser {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  avatar?: string;
}

const navGroups = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", to: "/instructor/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Teaching & Content",
    items: [
      { label: "My Courses", to: "/instructor/courses", icon: BookOpen },
      { label: "Modules & Lessons", to: "/instructor/content", icon: Layers3 },
      { label: "Learning Materials", to: "/instructor/materials", icon: FileText },
    ],
  },
  {
    label: "Assessments & AI",
    items: [
      { label: "Quizzes", to: "/instructor/quizzes", icon: ClipboardList },
      { label: "AI Quiz Generator", to: "/instructor/ai-quiz-generator", icon: Sparkles },
    ],
  },
  {
    label: "Learners & Insights",
    items: [
      { label: "Students & Progress", to: "/instructor/students", icon: Users },
      { label: "Performance", to: "/instructor/performance", icon: BarChart3 },
    ],
  },
  {
    label: "Communication & Account",
    items: [
      { label: "Announcements", to: "/instructor/announcements", icon: Megaphone },
      { label: "Notifications", to: "/instructor/notifications", icon: Bell },
      { label: "Profile", to: "/instructor/profile", icon: UserRound },
      { label: "Settings", to: "/instructor/settings", icon: Settings },
    ],
  },
] as const;

const breadcrumbLabels: Record<string, string> = {
  instructor: "Instructor Studio",
  dashboard: "Dashboard",
  courses: "My Courses",
  create: "Create Course",
  edit: "Edit",
  content: "Modules & Lessons",
  modules: "Modules",
  lessons: "Lessons",
  materials: "Learning Materials",
  quizzes: "Quizzes",
  "ai-quiz-generator": "AI Quiz Generator",
  "ai-drafts": "AI Quiz Generator",
  students: "Students & Progress",
  "student-progress": "Student Progress",
  performance: "Performance Analytics",
  announcements: "Announcements",
  notifications: "Notifications",
  profile: "Profile",
  settings: "Settings",
};

function readInstructorUser(): StoredInstructorUser {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "{}") as StoredInstructorUser;
  } catch {
    return {};
  }
}

export default function InstructorLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");
  const [user, setUser] = useState<StoredInstructorUser>(readInstructorUser);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const sync = () => setUser(readInstructorUser());
    window.addEventListener("auth-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("auth-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const crumbs = useMemo(() => {
    const parts = location.pathname.split("/").filter(Boolean);
    return parts.map((segment, index) => ({
      label:
        breadcrumbLabels[segment] ||
        (/^[0-9a-f]{24}$/i.test(segment) ? "Details" : segment.replace(/-/g, " ")),
      path: `/${parts.slice(0, index + 1).join("/")}`,
      isLast: index === parts.length - 1,
    }));
  }, [location.pathname]);

  const allLinks = useMemo(() => navGroups.flatMap((g) => [...g.items]), []);

  const filteredLinks = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    if (!q) return [];
    return allLinks.filter((item) => item.label.toLowerCase().includes(q));
  }, [allLinks, quickSearch]);

  const logout = () => {
    void logoutUser();
    disconnectSocket();
    clearAuthStorage();
    window.dispatchEvent(new Event("auth-change"));
    navigate("/login", { replace: true });
  };

  const initials = (user.name || "IN")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <NotificationsProvider>
      <AdminToastProvider>
        <div className="min-h-screen bg-slate-50 lg:flex lg:h-screen lg:min-h-0 lg:overflow-hidden">
          {sidebarOpen && (
            <button
              type="button"
              aria-label="Close navigation"
              className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[1px] lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Sidebar */}
          <aside
            className={`fixed inset-y-0 left-0 z-50 flex w-68 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
              sidebarOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <Link
                to="/instructor/dashboard"
                className="flex items-center gap-3"
                onClick={() => setSidebarOpen(false)}
              >
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-sm">
                  <GraduationCap size={19} />
                </div>
                <div>
                  <p className="text-sm font-bold tracking-tight text-slate-900">LearnSphere</p>
                  <p className="text-[11px] font-medium text-indigo-600">Instructor Studio</p>
                </div>
              </Link>
              <button
                type="button"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 py-4" aria-label="Instructor navigation">
              {navGroups.map((group) => (
                <div key={group.label}>
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {group.label}
                  </p>
                  <div className="mt-1.5 space-y-0.5">
                    {group.items.map(({ label, to, icon: Icon }) => (
                      <NavLink
                        key={to}
                        to={to}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                            isActive
                              ? "bg-indigo-50 text-indigo-700 font-semibold"
                              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          }`
                        }
                      >
                        <Icon size={17} className="shrink-0" />
                        <span className="truncate">{label}</span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            <div className="border-t border-slate-100 p-3.5">
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700"
              >
                <LogOut size={17} />
                Sign out
              </button>
            </div>
          </aside>

          {/* Main Area */}
          <div className="flex min-w-0 flex-1 flex-col lg:h-screen lg:min-h-0">
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
              <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-7">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                    aria-label="Open navigation"
                    onClick={() => setSidebarOpen(true)}
                  >
                    <Menu size={20} />
                  </button>

                  {/* Breadcrumbs */}
                  <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-sm sm:flex">
                    {crumbs.map((crumb, idx) => (
                      <span key={crumb.path} className="flex items-center gap-1.5">
                        {idx > 0 && <ChevronRight size={14} className="text-slate-400" />}
                        {crumb.isLast ? (
                          <span className="font-semibold capitalize text-slate-900">{crumb.label}</span>
                        ) : (
                          <Link
                            to={crumb.path === "/instructor" ? "/instructor/dashboard" : crumb.path}
                            className="capitalize text-slate-500 hover:text-indigo-600"
                          >
                            {crumb.label}
                          </Link>
                        )}
                      </span>
                    ))}
                  </nav>
                </div>

                <div className="flex items-center gap-2 sm:gap-3">
                  {/* Quick Jump Search */}
                  <div className="relative hidden md:block">
                    <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="search"
                      value={quickSearch}
                      onChange={(e) => setQuickSearch(e.target.value)}
                      placeholder="Jump to studio section…"
                      aria-label="Jump to studio section"
                      className="w-56 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white"
                    />
                    {filteredLinks.length > 0 && (
                      <div className="absolute right-0 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg z-50">
                        {filteredLinks.map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.to}
                              type="button"
                              onClick={() => {
                                navigate(item.to);
                                setQuickSearch("");
                              }}
                              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              <Icon size={14} />
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <NotificationDropdown />

                  {/* Profile Menu */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setProfileMenuOpen((v) => !v)}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:bg-slate-50"
                      aria-expanded={profileMenuOpen}
                      aria-label="Instructor account menu"
                    >
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.name || "Instructor"}
                          className="h-7 w-7 rounded-full object-cover"
                        />
                      ) : (
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                          {initials}
                        </span>
                      )}
                      <div className="hidden text-left sm:block">
                        <p className="max-w-[120px] truncate text-xs font-semibold text-slate-800">
                          {user.name || "Instructor"}
                        </p>
                        <p className="text-[10px] text-slate-500">Instructor</p>
                      </div>
                      <ChevronDown size={14} className="text-slate-400" />
                    </button>

                    {profileMenuOpen && (
                      <>
                        <button
                          type="button"
                          aria-label="Close profile menu"
                          className="fixed inset-0 z-40 cursor-default"
                          onClick={() => setProfileMenuOpen(false)}
                        />
                        <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                          <div className="border-b border-slate-100 px-3 py-2">
                            <p className="truncate text-xs font-bold text-slate-900">{user.name || "Instructor"}</p>
                            <p className="truncate text-[11px] text-slate-500">{user.email || ""}</p>
                          </div>
                          <Link
                            to="/instructor/profile"
                            onClick={() => setProfileMenuOpen(false)}
                            className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <UserRound size={14} /> Instructor Profile
                          </Link>
                          <Link
                            to="/instructor/settings"
                            onClick={() => setProfileMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Settings size={14} /> Account Settings
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              logout();
                            }}
                            className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <LogOut size={14} /> Sign out
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </header>

            <main className="flex-1 p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:p-8">
              <Outlet />
            </main>
            <NotificationToast />
          </div>
        </div>
      </AdminToastProvider>
    </NotificationsProvider>
  );
}
