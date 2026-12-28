
import { Navigate, Outlet, useLocation } from "react-router-dom";

interface ProtectedRouteProps { role?: "admin" | "instructor" | "student"; }

function ProtectedRoute({ role }: ProtectedRouteProps) {
  const { pathname, search, hash } = useLocation();
  const accessToken = sessionStorage.getItem("accessToken");
  let currentRole: string | undefined;
  try { currentRole = JSON.parse(sessionStorage.getItem("user") || "{}").role; } catch { currentRole = undefined; }

  if (!accessToken?.trim() || !currentRole || !["student", "instructor", "admin"].includes(currentRole)) {
    const login = role && role !== "student" ? "/login?portal=" + role : "/login";
    return <Navigate to={login} state={{ from: pathname + search + hash }} replace />;
  }
  if (role && role !== currentRole) {
    return <Navigate to={currentRole === "admin" ? "/admin/dashboard" : currentRole === "instructor" ? "/instructor/dashboard" : "/dashboard"} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
