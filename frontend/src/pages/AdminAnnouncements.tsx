import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Edit3,
  LoaderCircle,
  Mail,
  Megaphone,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { getAvailableCourses, type Course } from "../services/course.service";
import {
  createAnnouncement,
  deleteAnnouncement,
  getManagedAnnouncements,
  updateAnnouncement,
  updateAnnouncementStatus,
  type Announcement,
  type AnnouncementAudience,
} from "../services/announcement.service";
import AdminPagination from "../components/admin/AdminPagination";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import AdminEmptyState from "../components/admin/AdminEmptyState";
import { AdminTableSkeleton } from "../components/admin/AdminSkeleton";

const PAGE_SIZE = 15;
type ManagedAnnouncement = Announcement & {
  course?: string | { _id: string; title: string } | null;
  instructor?: string | { _id: string; name: string };
};

const messageFrom = (reason: unknown) =>
  (reason as { response?: { data?: { message?: string } } }).response?.data?.message ||
  "The request could not be completed. Please try again.";

const showDate = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : "—";

function readRole(): string {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "{}").role || "";
  } catch {
    return "";
  }
}

export default function AdminAnnouncements() {
  const isAdmin = readRole() === "admin";
  const [rows, setRows] = useState<ManagedAnnouncement[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [audienceFilter, setAudienceFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<ManagedAnnouncement | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [targetAudience, setTargetAudience] = useState<AnnouncementAudience>(
    isAdmin ? "everyone" : "course"
  );
  const [courseId, setCourseId] = useState("");

  // Publish modal
  const [publishTarget, setPublishTarget] = useState<ManagedAnnouncement | null>(null);
  const [sendEmail, setSendEmail] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [result, firstCourses] = await Promise.all([
        getManagedAnnouncements(page, PAGE_SIZE, {
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          targetAudience: isAdmin && audienceFilter ? audienceFilter : undefined,
        }),
        getAvailableCourses(1, 50),
      ]);
      setRows(result.announcements);
      setTotal(result.pagination.total);
      setPages(Math.max(1, result.pagination.totalPages));
      let allCourses = firstCourses.data;
      if (firstCourses.pagination.totalPages > 1) {
        const rest = await Promise.all(
          Array.from({ length: firstCourses.pagination.totalPages - 1 }, (_, index) =>
            getAvailableCourses(index + 2, 50)
          )
        );
        allCourses = [...allCourses, ...rest.flatMap((item) => item.data)];
      }
      setCourses(allCourses);
    } catch (reason) {
      setError(messageFrom(reason));
    } finally {
      setLoading(false);
    }
  }, [audienceFilter, isAdmin, page, search, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const startCreate = () => {
    setEditing(null);
    setTitle("");
    setMessage("");
    setTargetAudience(isAdmin ? "everyone" : "course");
    setCourseId("");
    setActionError("");
    setSuccess("");
    setFormOpen(true);
  };

  const startEdit = (item: ManagedAnnouncement) => {
    setEditing(item);
    setTitle(item.title);
    setMessage(item.message);
    setTargetAudience(item.targetAudience || "course");
    setCourseId(typeof item.course === "object" && item.course ? item.course._id : "");
    setActionError("");
    setSuccess("");
    setFormOpen(true);
  };

  const saveDraft = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      title.trim().length < 3 ||
      title.trim().length > 150 ||
      message.trim().length < 5 ||
      message.trim().length > 5000 ||
      (targetAudience === "course" && !courseId)
    ) {
      setActionError(
        "Enter a valid title (3–150 chars), message (5–5000 chars), and course if targeting a specific course."
      );
      return;
    }
    setSaving(true);
    setActionError("");
    setSuccess("");
    try {
      if (editing) {
        await updateAnnouncement(editing._id, {
          title: title.trim(),
          message: message.trim(),
          ...(isAdmin
            ? {
                targetAudience,
                courseId: targetAudience === "course" ? courseId : null,
              }
            : {}),
        });
      } else {
        await createAnnouncement({
          title: title.trim(),
          message: message.trim(),
          targetAudience: isAdmin ? targetAudience : "course",
          courseId: targetAudience === "course" ? courseId : undefined,
        });
      }
      setSuccess(editing ? "Announcement draft updated." : "Announcement draft created.");
      setFormOpen(false);
      await load();
    } catch (reason) {
      setActionError(messageFrom(reason));
    } finally {
      setSaving(false);
    }
  };

  const confirmPublish = async () => {
    if (!publishTarget) return;
    setPublishing(true);
    setActionError("");
    setSuccess("");
    try {
      const result = await updateAnnouncementStatus(publishTarget._id, "published", sendEmail);
      setSuccess(
        `Published! ${result.notificationsCreated} in-app notification(s) sent${
          result.emailsSent ? ` and ${result.emailsSent} email(s) dispatched` : ""
        }.${result.notificationError ? ` ${result.notificationError}` : ""}`
      );
      setPublishTarget(null);
      setSendEmail(false);
      await load();
    } catch (reason) {
      setActionError(messageFrom(reason));
    } finally {
      setPublishing(false);
    }
  };

  const archiveItem = async (item: ManagedAnnouncement) => {
    if (!window.confirm(`Deactivate / archive "${item.title}"?`)) return;
    setActionError("");
    setSuccess("");
    try {
      await updateAnnouncementStatus(item._id, "archived");
      setSuccess("Announcement deactivated.");
      await load();
    } catch (reason) {
      setActionError(messageFrom(reason));
    }
  };

  const removeDraft = async (item: ManagedAnnouncement) => {
    if (!window.confirm(`Delete draft "${item.title}" permanently?`)) return;
    setActionError("");
    setSuccess("");
    try {
      await deleteAnnouncement(item._id);
      setSuccess("Draft deleted.");
      await load();
    } catch (reason) {
      setActionError(messageFrom(reason));
    }
  };

  return (
    <section className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <Megaphone size={15} /> Communications
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Announcement Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? "Broadcast platform announcements to students, instructors, everyone, or specific courses without duplicate notifications."
              : "Manage course announcements. Publishing notifies enrolled students."}
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={17} /> New Announcement
        </button>
      </header>

      {actionError && !formOpen && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {actionError}
        </p>
      )}
      {success && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {success}
        </p>
      )}

      {/* Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className={`grid gap-3 ${isAdmin ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          <label className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search announcements"
              placeholder="Search title or message…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived / Deactivated</option>
          </select>
          {isAdmin && (
            <select
              aria-label="Filter by audience"
              value={audienceFilter}
              onChange={(e) => {
                setAudienceFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
            >
              <option value="">All audiences</option>
              <option value="everyone">Everyone</option>
              <option value="students">Students</option>
              <option value="instructors">Instructors</option>
              <option value="course">Course-specific</option>
            </select>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {error ? (
          <div className="p-6">
            <p role="alert" className="text-sm text-rose-700">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : loading && !rows.length ? (
          <AdminTableSkeleton rows={5} cols={6} />
        ) : !rows.length ? (
          <AdminEmptyState
            icon={Megaphone}
            title="No announcements found"
            description="Create a draft announcement to communicate important updates."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Announcement</th>
                  <th className="px-4 py-3">Audience</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Published</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((item) => (
                  <tr key={item._id} className="align-top hover:bg-slate-50/70">
                    <td className="max-w-md px-5 py-4">
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                        {item.message}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <AdminStatusBadge status={item.targetAudience || "course"} />
                      {typeof item.course === "object" && item.course && (
                        <p className="mt-1 text-xs text-slate-500">{item.course.title}</p>
                      )}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {typeof item.instructor === "object" && item.instructor
                        ? item.instructor.name
                        : "—"}
                    </td>
                    <td className="px-4 py-4">
                      <AdminStatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500">
                      {showDate(item.publishedAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {item.status === "draft" && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Edit3 size={12} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPublishTarget(item);
                                setSendEmail(false);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                            >
                              <Send size={12} /> Publish
                            </button>
                            <button
                              type="button"
                              onClick={() => void removeDraft(item)}
                              aria-label={`Delete ${item.title}`}
                              className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
                        )}
                        {item.status === "published" && (
                          <button
                            type="button"
                            onClick={() => void archiveItem(item)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            Deactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!error && (
          <AdminPagination
            page={page}
            totalPages={pages}
            total={total}
            label="announcements"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </section>

      {/* Draft Create/Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setFormOpen(false);
          }}
        >
          <section role="dialog" aria-modal="true" className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <header className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editing ? "Edit Announcement Draft" : "Create Announcement Draft"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Drafts are saved safely and notifications are sent only once when published.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={(event) => void saveDraft(event)} className="space-y-4 p-6">
              {isAdmin && (
                <label className="block text-sm font-medium text-slate-700">
                  Target Audience
                  <select
                    value={targetAudience}
                    onChange={(event) => {
                      const next = event.target.value as AnnouncementAudience;
                      setTargetAudience(next);
                      if (next !== "course") setCourseId("");
                    }}
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="everyone">Everyone (Students & Instructors)</option>
                    <option value="students">All Students</option>
                    <option value="instructors">All Instructors</option>
                    <option value="course">Specific Course Enrollees</option>
                  </select>
                </label>
              )}

              {targetAudience === "course" && (
                <label className="block text-sm font-medium text-slate-700">
                  Course
                  <select
                    required
                    value={courseId}
                    onChange={(event) => setCourseId(event.target.value)}
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="">Select course…</option>
                    {courses.map((course) => (
                      <option key={course._id} value={course._id}>
                        {course.title} · {course.status}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block text-sm font-medium text-slate-700">
                Title
                <input
                  required
                  minLength={3}
                  maxLength={150}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Enter a clear announcement headline…"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Message
                <textarea
                  required
                  minLength={5}
                  maxLength={5000}
                  rows={6}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Write your announcement message…"
                  className="mt-1.5 block w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
                <span className="mt-1 block text-right text-xs text-slate-400">
                  {message.length}/5000
                </span>
              </label>

              {actionError && (
                <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  {actionError}
                </p>
              )}

              <footer className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                  {editing ? "Save Draft" : "Save Draft"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {/* Publish Confirmation Modal with Email Option */}
      {publishTarget && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !publishing) setPublishTarget(null);
          }}
        >
          <section role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Publish Announcement?</h2>
            <p className="mt-2 text-sm text-slate-600">
              “{publishTarget.title}” will be published to{" "}
              <strong className="capitalize">{publishTarget.targetAudience || "course"}</strong>{" "}
              recipients with real-time in-app notifications. Duplicates are automatically prevented.
            </p>
            <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <span>
                <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <Mail size={13} /> Also send via email (if SMTP is configured)
                </span>
                <span className="mt-0.5 block text-slate-500">
                  Emails are dispatched in BCC batches via the existing mailing service.
                </span>
              </span>
            </label>
            <footer className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={publishing}
                onClick={() => setPublishTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={() => void confirmPublish()}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {publishing ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />}
                Publish Now
              </button>
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}
