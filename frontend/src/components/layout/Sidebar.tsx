
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  Compass,
  GraduationCap,
  UserRound,
  ClipboardList,
  X,
  Sparkles,
  BarChart3,
  TrendingUp,
  Presentation,
  ShieldCheck,
  Users,
  LibraryBig,
  UserRoundCheck,
  Bell,
  Megaphone,
  CalendarDays,
} from "lucide-react";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const baseNavigationItems = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "My Courses",
    path: "/my-courses",
    icon: BookOpen,
  },
  {
    name: "Explore Courses",
    path: "/available-courses",
    icon: Compass,
  },
  {
    name: "Quizzes",
    path: "/quizzes",
    icon: ClipboardList,
  },
  {
    name: "Notifications",
    path: "/notifications",
    icon: Bell,
  },
  {
    name: "My Profile",
    path: "/profile",
    icon: UserRound,
  },
];

function Sidebar({ isOpen = true, onClose }: SidebarProps) {
  let role: string | undefined;
  try {
    role = JSON.parse(sessionStorage.getItem("user") || "{}").role as string | undefined;
  } catch {
    role = undefined;
  }
  const navigationItems = role === "admin"
      ? [
        { name: "Admin Dashboard", path: "/admin/dashboard", icon: ShieldCheck },
        { name: "User Management", path: "/admin/users", icon: Users },
        { name: "Course Management", path: "/admin/courses", icon: LibraryBig },
        { name: "Enrollments", path: "/admin/enrollments", icon: UserRoundCheck },
        { name: "Announcements", path: "/admin/announcements", icon: Megaphone },
        { name: "Quizzes", path: "/quizzes", icon: ClipboardList },
        { name: "My Profile", path: "/profile", icon: UserRound },
      ]
      : role === "instructor"
      ? [
        { name: "Instructor Dashboard", path: "/instructor/dashboard", icon: Presentation },
        { name: "Quizzes", path: "/quizzes", icon: ClipboardList },
        { name: "My Profile", path: "/profile", icon: UserRound },
      ]
      : role === "student"
      ? [...baseNavigationItems.slice(0, 4),
      { name: "Study Planner", path: "/study-planner", icon: CalendarDays },
      { name: "Student Progress", path: "/student-progress", icon: TrendingUp },
      { name: "AI Assistant", path: "/ai-assistant", icon: Sparkles },
      { name: "AI Analytics", path: "/ai-analytics", icon: BarChart3 },
      { name: "Announcements", path: "/announcements", icon: Megaphone },
      ...baseNavigationItems.slice(4)]
    : baseNavigationItems;

  return (
    <>
      {/* MOBILE OVERLAY */}
      {isOpen && onClose && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* LOGO */}
        <div className="flex h-20 items-center justify-between border-b border-slate-100 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <GraduationCap size={24} />
            </div>

            <div>
              <h1 className="text-lg font-bold text-slate-900">
                LearnSphere
              </h1>
              <p className="text-xs text-slate-500">
                Learning Platform
              </p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 space-y-2 px-4 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Main Menu
          </p>

          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`
                }
              >
                <Icon size={20} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* FOOTER */}
        <div className="border-t border-slate-100 p-5">
          <p className="text-xs text-slate-400">
            Learn smarter. Grow faster.
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500">
            LearnSphere learning platform
          </p>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
