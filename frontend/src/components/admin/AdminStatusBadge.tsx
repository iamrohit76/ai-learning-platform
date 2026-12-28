const statusStyles: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  published: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  completed: "bg-blue-50 text-blue-700 ring-blue-200/70",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  pending: "bg-amber-50 text-amber-800 ring-amber-200/70",
  pending_instructor: "bg-amber-50 text-amber-800 ring-amber-200/70",
  pending_admin: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  under_review: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  open: "bg-rose-50 text-rose-700 ring-rose-200/70",
  draft: "bg-slate-100 text-slate-700 ring-slate-200/70",
  inactive: "bg-slate-100 text-slate-600 ring-slate-200/70",
  archived: "bg-slate-100 text-slate-600 ring-slate-200/70",
  dismissed: "bg-slate-100 text-slate-600 ring-slate-200/70",
  discarded: "bg-slate-100 text-slate-500 ring-slate-200/70",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200/70",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200/70",
  suspended: "bg-rose-50 text-rose-700 ring-rose-200/70",
  high: "bg-rose-50 text-rose-700 ring-rose-200/70",
  medium: "bg-amber-50 text-amber-800 ring-amber-200/70",
  low: "bg-slate-100 text-slate-600 ring-slate-200/70",
};

const statusLabels: Record<string, string> = {
  pending_instructor: "Awaiting instructor",
  pending_admin: "Ready for admin",
  under_review: "Under review",
  in_progress: "In progress",
  everyone: "Everyone",
  students: "Students",
  instructors: "Instructors",
  course: "Course",
};

export default function AdminStatusBadge({ status, label }: { status: string; label?: string }) {
  const style = statusStyles[status] || "bg-slate-100 text-slate-700 ring-slate-200/70";
  const text = label || statusLabels[status] || status.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${style}`}
    >
      {text}
    </span>
  );
}
