import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  School,
  UserRound,
} from "lucide-react";

import AuthLayout from "../components/auth/AuthLayout";
import { registerUser } from "../services/auth.service";
import PasswordStrength from "../components/auth/PasswordStrength";
import { passwordError } from "../services/passwordRules";

type RegisterRole = "student" | "instructor";

function Register() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const role: RegisterRole = searchParams.get("role") === "instructor" ? "instructor" : "student";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const selectRole = (nextRole: RegisterRole) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextRole === "student") nextParams.delete("role");
    else nextParams.set("role", nextRole);
    setSearchParams(nextParams, { replace: true });
    setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please fill in all required fields.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (name.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    const issue = passwordError(password);
    if (issue) {
      setError(issue);
      return;
    }
    if (!acceptedTerms) {
      setError("Please agree to the Terms of Service and Privacy Policy to continue.");
      return;
    }

    try {
      setLoading(true);
      const response = await registerUser(name.trim(), email.trim(), password, role);
      if (!response.success) {
        setError(response.message || "Registration failed.");
        return;
      }

      navigate("/verify-email", {
        replace: true,
        state: { registered: true, role, sent: response.data?.verificationSent !== false },
      });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.errors?.[0]?.message || err.response?.data?.message || "Unable to create your account. Please try again.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50";
  const roles: { value: RegisterRole; label: string; Icon: typeof GraduationCap }[] = [
    { value: "student", label: "Student", Icon: GraduationCap },
    { value: "instructor", label: "Instructor", Icon: School },
  ];

  return (
    <AuthLayout
      eyebrow="YOUR LEARNING JOURNEY"
      title="Create your account"
      description="Get started with your free LearnSphere account"
    >
      <div className="mb-5 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1" role="group" aria-label="Choose account type">
        {roles.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={role === value}
            disabled={loading}
            onClick={() => selectRole(value)}
            className={`flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all duration-200 disabled:opacity-60 ${role === value ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" : "text-slate-600 hover:bg-white hover:text-slate-900"}`}
          >
            <Icon size={17} />{label}
          </button>
        ))}
      </div>

      {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm leading-5 text-rose-700" role="alert">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-slate-700">Full name</label>
          <div className="relative">
            <UserRound size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="name" type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="John Doe" autoComplete="name" minLength={2} maxLength={100} required disabled={loading} className={inputClass} />
          </div>
        </div>

        <div>
          <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-700">Email address</label>
          <div className="relative">
            <Mail size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" autoCapitalize="none" spellCheck={false} required disabled={loading} className={inputClass} />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
          <div className="relative">
            <LockKeyhole size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Create a password" autoComplete="new-password" minLength={8} maxLength={72} required disabled={loading} className={inputClass} />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} disabled={loading} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50">
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          <PasswordStrength password={password}/>
        </div>

        <div>
          <label htmlFor="confirmPassword" className="mb-1.5 block text-xs font-semibold text-slate-700">Confirm password</label>
          <div className="relative">
            <LockKeyhole size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" autoComplete="new-password" maxLength={72} required disabled={loading} className={inputClass} />
            <button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide password" : "Show password"} aria-pressed={showConfirmPassword} disabled={loading} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50">
              {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 pt-0.5 text-xs leading-5 text-slate-600">
          <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} disabled={loading} className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600" />
          <span>I agree to the <a href="/#terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-600 hover:underline">Terms of Service</a> and <a href="/#privacy" target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-600 hover:underline">Privacy Policy</a></span>
        </label>

        <button type="submit" disabled={loading} className="mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-200 active:translate-y-0 disabled:cursor-wait disabled:opacity-70">
          {loading ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />Creating account…</> : <>Create {role} account <ArrowRight size={17} /></>}
        </button>
      </form>

      <p className="mt-4 text-center text-xs text-slate-500">
        Already have an account?{" "}
        <Link to={role === "instructor" ? "/login?portal=instructor" : "/login"} className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700 hover:underline">Sign In <ArrowRight size={13} /></Link>
      </p>
    </AuthLayout>
  );
}

export default Register;
