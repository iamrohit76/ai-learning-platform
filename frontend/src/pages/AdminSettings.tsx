import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Cloud,
  Database,
  Mail,
  RefreshCw,
  Server,
  Settings,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { getAdminSystemInfo, type SystemInfo } from "../services/adminSystem.service";

const formatUptime = (seconds: number) => {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m ${seconds % 60}s`;
};

function StatusPill({
  ok,
  okLabel,
  failLabel,
}: {
  ok: boolean;
  okLabel: string;
  failLabel: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
      }`}
    >
      {ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
      {ok ? okLabel : failLabel}
    </span>
  );
}

export default function AdminSettings() {
  const [info, setInfo] = useState<SystemInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setInfo(await getAdminSystemInfo());
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "System diagnostics could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <Settings size={15} /> System Administration
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Account & Platform Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live backend service readiness, security posture, and quick account settings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh Status
        </button>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      {/* Integration Status */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Service Diagnostics</h2>
          <p className="text-xs text-slate-500">
            Live configuration state reported by the API server (secrets are never exposed).
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <Database size={19} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">MongoDB Database</p>
                <p className="text-xs text-slate-500">Primary data store for users, courses, and analytics</p>
              </div>
            </div>
            {info ? (
              <StatusPill
                ok={info.databaseStatus === "connected"}
                okLabel="Connected"
                failLabel={info.databaseStatus}
              />
            ) : (
              <span className="text-xs text-slate-400">Checking…</span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600">
                <Cloud size={19} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Cloudinary Media Storage</p>
                <p className="text-xs text-slate-500">Used for avatars, category images, and course materials</p>
              </div>
            </div>
            {info ? (
              <StatusPill
                ok={info.cloudinaryConfigured}
                okLabel="Configured"
                failLabel="Not configured"
              />
            ) : (
              <span className="text-xs text-slate-400">Checking…</span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <Mail size={19} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">SMTP Email Service</p>
                <p className="text-xs text-slate-500">Password resets and optional announcement emails</p>
              </div>
            </div>
            {info ? (
              <StatusPill
                ok={info.emailConfigured}
                okLabel="Configured"
                failLabel="Not configured"
              />
            ) : (
              <span className="text-xs text-slate-400">Checking…</span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600">
                <Sparkles size={19} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Gemini AI Integration</p>
                <p className="text-xs text-slate-500">Powers summaries, explanations, and AI question drafts</p>
              </div>
            </div>
            {info ? (
              <StatusPill
                ok={info.aiConfigured}
                okLabel="Configured"
                failLabel="Not configured"
              />
            ) : (
              <span className="text-xs text-slate-400">Checking…</span>
            )}
          </div>
        </div>
      </section>

      {/* Server Info */}
      {info && (
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Server size={18} className="text-indigo-600" />
            <p className="mt-3 text-xs text-slate-500">Environment</p>
            <p className="mt-1 text-base font-bold capitalize text-slate-900">{info.environment}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <RefreshCw size={18} className="text-emerald-600" />
            <p className="mt-3 text-xs text-slate-500">Server Uptime</p>
            <p className="mt-1 text-base font-bold text-slate-900">{formatUptime(info.uptimeSeconds)}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <ShieldCheck size={18} className="text-blue-600" />
            <p className="mt-3 text-xs text-slate-500">Runtime</p>
            <p className="mt-1 text-base font-bold text-slate-900">{info.nodeVersion}</p>
          </div>
        </section>
      )}

      {/* Account & Security Links */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Admin Account & Governance</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link
            to="/admin/profile"
            className="rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/40"
          >
            <p className="text-sm font-semibold text-slate-900">Edit Admin Profile & Password</p>
            <p className="mt-1 text-xs text-slate-500">Update personal info, upload avatar, or rotate password.</p>
          </Link>
          <Link
            to="/admin/course-approvals"
            className="rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/40"
          >
            <p className="text-sm font-semibold text-slate-900">Course Approval Policy</p>
            <p className="mt-1 text-xs text-slate-500">All instructor courses require admin review before publishing.</p>
          </Link>
          <Link
            to="/admin/ai-content"
            className="rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/40"
          >
            <p className="text-sm font-semibold text-slate-900">AI Content Governance</p>
            <p className="mt-1 text-xs text-slate-500">AI drafts require instructor review before admin clearance.</p>
          </Link>
          <Link
            to="/admin/reports"
            className="rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/40"
          >
            <p className="text-sm font-semibold text-slate-900">Moderation Queue</p>
            <p className="mt-1 text-xs text-slate-500">Manage reported courses, lessons, quizzes, and users.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}
