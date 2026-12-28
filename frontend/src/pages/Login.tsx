import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";

import LoginLayout from "../components/auth/LoginLayout";
import { loginUser } from "../services/auth.service";
import { storeAuthSession } from "../services/authStorage";
import { connectSocket } from "../services/socket.service";

type Role = "student" | "instructor" | "admin";

const roles: Role[] = ["student", "instructor", "admin"];
const roleCopy: Record<Role, { description: string }> = {
  student: {
    description: "Sign in to continue your learning journey.",
  },
  instructor: {
    description: "Sign in to inspire learners and manage your courses.",
  },
  admin: {
    description: "Sign in to securely manage your LearnSphere platform.",
  },
};

const roleIcon = {
  student: GraduationCap,
  instructor: BookOpen,
  admin: ShieldCheck,
} satisfies Record<Role, typeof GraduationCap>;

function Login() {
  const navigate = useNavigate();
  const { state, search } = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<Role>(() => {
    const portal = new URLSearchParams(search).get("portal");
    return portal === "admin" || portal === "instructor" ? portal : "student";
  });

  const selectRole = (nextRole: Role) => {
    setRole(nextRole);
    setError("");
  };

  const handleRoleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const currentIndex = roles.indexOf(role);
    const nextIndex = event.key === "ArrowRight" || event.key === "ArrowDown"
      ? (currentIndex + 1) % roles.length
      : event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? (currentIndex + roles.length - 1) % roles.length
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? roles.length - 1
            : -1;

    if (nextIndex >= 0) {
      event.preventDefault();
      selectRole(roles[nextIndex]);
      document.getElementById(`role-${roles[nextIndex]}`)?.focus();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await loginUser(email.trim(), password, role, rememberMe);

      if (!response.success || !response.data) {
        setError(response.message || "Login failed. Please try again.");
        return;
      }

      const { user, accessToken, refreshToken } = response.data;

      if (!accessToken || !refreshToken || !user) {
        setError("Invalid login response from server.");
        return;
      }

      if (user.role !== role) {
        setError(`This account is registered as ${user.role}. Select the matching role to sign in.`);
        return;
      }

      storeAuthSession(user, { accessToken, refreshToken }, rememberMe);
      window.dispatchEvent(new Event("auth-change"));
      connectSocket(accessToken);

      const from = state?.from;
      const allowed = typeof from === "string" && from.startsWith("/" + role + "/")
        && !from.includes("\\") && new URL(from, window.location.origin).pathname.startsWith("/" + role + "/");
      navigate(allowed ? from : "/" + role + "/dashboard", { replace: true });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.errors?.[0]?.message || err.response?.data?.message ||
          "Unable to sign in. Please check your credentials and try again.",
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const roleTabs = (
    <div className="auth-role-tabs" role="tablist" aria-label="Choose account type">
      {roles.map((item) => {
        const Icon = roleIcon[item];
        return (
          <button
            id={`role-${item}`}
            key={item}
            type="button"
            role="tab"
            aria-selected={role === item}
            aria-controls="login-panel"
            tabIndex={role === item ? 0 : -1}
            disabled={loading}
            onClick={() => selectRole(item)}
            onKeyDown={handleRoleKeyDown}
            className={`auth-role-tab${role === item ? " is-active" : ""}`}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{item[0].toUpperCase() + item.slice(1)}</span>
          </button>
        );
      })}
      <span className={`auth-role-indicator auth-role-indicator--${role}`} aria-hidden="true" />
    </div>
  );

  return (
    <LoginLayout
      eyebrow="SIGN IN TO LEARNSPHERE"
      title="Welcome Back!"
      description={roleCopy[role].description}
      header={roleTabs}
    >
      <div id="login-panel" role="tabpanel" aria-labelledby={`role-${role}`}>
        {error && <div className="auth-alert" role="alert">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="email">Email address</label>
            <div className="auth-input-wrap">
              <Mail size={18} aria-hidden="true" />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="auth-field">
            <div className="auth-label-row">
              <label htmlFor="password">Password</label>
              <Link to="/forgot-password" className="auth-text-link">Forgot password?</Link>
            </div>
            <div className="auth-input-wrap">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                disabled={loading}
              />
              <button
                className="auth-visibility"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                disabled={loading}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <label className="auth-remember" htmlFor="remember-me">
            <input
              id="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              disabled={loading}
            />
            <span>Remember me for 30 days</span>
          </label>

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? (
              <>
                <span className="auth-spinner" aria-hidden="true" />
                Signing in…
              </>
            ) : (
              <>
                Sign In as {role[0].toUpperCase() + role.slice(1)}
                <ArrowRight size={18} aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        {role === "admin" ? (
          <p className="auth-switch auth-admin-note">
            Administrator accounts are created securely by your platform administrator.
          </p>
        ) : role === "instructor" ? (
          <p className="auth-switch">
            New to LearnSphere?{" "}
            <Link to="/register?role=instructor" className="auth-text-link">Create instructor account <ArrowRight size={14} /></Link>
          </p>
        ) : (
          <p className="auth-switch">
            New to LearnSphere?{" "}
            <Link to="/register" className="auth-text-link">Create an account <ArrowRight size={14} /></Link>
          </p>
        )}
      </div>
    </LoginLayout>
  );
}

export default Login;
