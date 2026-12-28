import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Flag,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  UserRoundCheck,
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

interface StoredAdminUser {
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
      { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Analytics", to: "/admin/analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Users",
    items: [
      { label: "Students", to: "/admin/students", icon: Users },
      { label: "Instructors", to: "/admin/instructors", icon: GraduationCap },
      { label: "Enrollments", to: "/admin/enrollments", icon: UserRoundCheck },
    ],
  },
  {
    label: "Content & Review",
    items: [
      { label: "Categories", to: "/admin/categories", icon: FolderKanban },
      { label: "Courses", to: "/admin/courses", icon: BookOpen },
      { label: "Course Approvals", to: "/admin/course-approvals", icon: ClipboardCheck },
      { label: "Quiz Monitoring", to: "/admin/quizzes", icon: ClipboardList },
      { label: "AI Content", to: "/admin/ai-content", icon: Sparkles },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Reports", to: "/admin/reports", icon: Flag },
      { label: "Announcements", to: "/admin/announcements", icon: Megaphone },
      { label: "Notifications", to: "/admin/notifications", icon: Bell },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Admin Profile", to: "/admin/profile", icon: UserRound },
      { label: "Settings", to: "/admin/settings", icon: Settings },
    ],
  },
] as const;

const breadcrumbLabels: Record<string, string> = {
  admin: "Admin Portal",
  dashboard: "Dashboard",
  analytics: "Analytics",
  students: "Students",
  instructors: "Instructors",
  enrollments: "Enrollments",
  categories: "Categories",
  courses: "Courses",
  "course-approvals": "Course Approvals",
  quizzes: "Quiz Monitoring",
  "ai-content": "AI Content Review",
  reports: "Reported Content",
  announcements: "Announcements",
  notifications: "Notifications",
  profile: "Profile",
  settings: "Settings",
};

function readAdminUser(): StoredAdminUser {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "{}") as StoredAdminUser;
  } catch {
    return {};
  }
}

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");
  const [adminUser, setAdminUser] = useState<StoredAdminUser>(readAdminUser);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const sync = () => setAdminUser(readAdminUser());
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
      label: breadcrumbLabels[segment] || segment.replace(/-/g, " "),
      path: `/${parts.slice(0, index + 1).join("/")}`,
      isLast: index === parts.length - 1,
    }));
  }, [location.pathname]);

  const allLinks = useMemo(
    () => navGroups.flatMap((group) => [...group.items]),
    []
  );

  const searchMatches = useMemo(() => {
    const query = quickSearch.trim().toLowerCase();
    if (!query) return [];
    return allLinks.filter((item) => item.label.toLowerCase().includes(query)).slice(0, 5);
  }, [allLinks, quickSearch]);

  const initials = (adminUser.name || "Admin")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const logout = () => {
    void logoutUser();
    disconnectSocket();
    clearAuthStorage();
    window.dispatchEvent(new Event("auth-change"));
    navigate("/login?portal=admin", { replace: true });
  };

  return (
    <NotificationsProvider>
      <AdminToastProvider>
        <div className="min-h-screen bg-slate-50 lg:flex">
          {sidebarOpen && (
            <button
              type="button"
              aria-label="Close admin sidebar"
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
            />
          )}

          {/* Dedicated Admin Sidebar */}
          <aside
            className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
              sidebarOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
              <Link to="/admin/dashboard" className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight text-slate-900">LearnSphere</p>
                  <p className="text-[11px] font-medium text-indigo-600">Admin Console</p>
                </div>
              </Link>
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
              >
                <X size={19} />
              </button>
            </div>

            <nav aria-label="Admin navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
              {navGroups.map((group) => (
                <div key={group.label}>
                  <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map(({ label, to, icon: Icon }) => (
                      <NavLink
                        key={to}
                        to={to}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                            isActive
                              ? "bg-indigo-50 text-indigo-700"
                              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          }`
                        }
                      >
                        <Icon size={18} className="shrink-0" />
                        <span className="truncate">{label}</span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            <div className="shrink-0 border-t border-slate-100 p-3">
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut size={18} />
                Sign out
              </button>
            </div>
          </aside>

          {/* Main Column */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Top Header */}
            <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  aria-label="Open admin navigation"
                  onClick={() => setSidebarOpen(true)}
                  className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                >
                  <Menu size={20} />
                </button>

                {/* Breadcrumbs */}
                <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex">
                  {crumbs.map((crumb) => (
                    <span key={crumb.path} className="flex min-w-0 items-center gap-1.5">
                      {crumb.isLast ? (
                        <span className="truncate font-semibold capitalize text-slate-900">
                          {crumb.label}
                        </span>
                      ) : (
                        <>
                          <Link
                            to={crumb.path === "/admin" ? "/admin/dashboard" : crumb.path}
                            className="truncate text-slate-500 hover:text-indigo-600"
                          >
                            {crumb.label}
                          </Link>
                          <ChevronRight size={14} className="shrink-0 text-slate-300" />
                        </>
                      )}
                    </span>
                  ))}
                </nav>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                {/* Quick Admin Navigation Search */}
                <div className="relative hidden md:block">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    aria-label="Quick jump to admin page"
                    placeholder="Jump to page…"
                    value={quickSearch}
                    onChange={(event) => setQuickSearch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && searchMatches[0]) {
                        navigate(searchMatches[0].to);
                        setQuickSearch("");
                      }
                      if (event.key === "Escape") setQuickSearch("");
                    }}
                    className="w-48 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:w-64 focus:border-indigo-400 focus:bg-white"
                  />
                  {searchMatches.length > 0 && (
                    <ul className="absolute right-0 mt-1.5 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                      {searchMatches.map(({ label, to, icon: Icon }) => (
                        <li key={to}>
                          <button
                            type="button"
                            onClick={() => {
                              navigate(to);
                              setQuickSearch("");
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Icon size={15} />
                            {label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Notifications */}
                <NotificationDropdown notificationsPath="/admin/notifications" />

                {/* Admin Profile Menu */}
                <div className="relative">
                  <button
                    type="button"
                    aria-expanded={profileMenuOpen}
                    onClick={() => setProfileMenuOpen((value) => !value)}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 text-left transition hover:bg-slate-50"
                  >
                    <div className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700">
                      {adminUser.avatar ? (
                        <img
                          src={adminUser.avatar}
                          alt={adminUser.name || "Admin"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        initials
                      )}
                    </div>
                    <div className="hidden max-w-[8rem] sm:block">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {adminUser.name || "Administrator"}
                      </p>
                      <p className="truncate text-[10px] font-medium capitalize text-slate-500">
                        {adminUser.role || "admin"}
                      </p>
                    </div>
                    <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
                  </button>

                  {profileMenuOpen && (
                    <>
                      <button
                        type="button"
                        aria-label="Close profile menu"
                        onClick={() => setProfileMenuOpen(false)}
                        className="fixed inset-0 z-40 cursor-default"
                      />
                      <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                        <div className="border-b border-slate-100 px-3 py-2.5">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {adminUser.name || "Administrator"}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {adminUser.email || "admin@learnsphere"}
                          </p>
                        </div>
                        <Link
                          to="/admin/profile"
                          onClick={() => setProfileMenuOpen(false)}
                          className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <UserRound size={16} /> Admin Profile
                        </Link>
                        <Link
                          to="/admin/settings"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <Settings size={16} /> Settings
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            logout();
                          }}
                          className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-slate-100 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                        >
                          <LogOut size={16} /> Sign out
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </header>

            <main className="flex-1 p-4 sm:p-6 lg:p-8">
              <Outlet />
            </main>
            <NotificationToast />
          </div>
        </div>
      </AdminToastProvider>
    </NotificationsProvider>
  );
}
