import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  BookOpen,
  Edit3,
  FolderKanban,
  LoaderCircle,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AdminEmptyState from "../components/admin/AdminEmptyState";
import AdminPagination from "../components/admin/AdminPagination";
import { AdminTableSkeleton } from "../components/admin/AdminSkeleton";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import { useAdminToast } from "../components/admin/AdminToast";
import {
  createCategory,
  deleteCategory,
  getCategories,
  getCategoryWithCourses,
  syncCategoriesFromCourses,
  updateCategory,
  uploadCategoryImage,
  type Category,
  type CategoryDetailResult,
} from "../services/adminCategories.service";

const LIMIT = 18;

export default function AdminCategories() {
  const toast = useAdminToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [uncataloged, setUncataloged] = useState<Array<{ name: string; courseCount: number }>>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"" | "true" | "false">("");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Courses modal
  const [viewCategory, setViewCategory] = useState<CategoryDetailResult | null>(null);
  const [viewLoading, setViewLoading] = useState(false);

  // Delete / Reassign modal
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [reassignTo, setReassignTo] = useState("");
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [result, full] = await Promise.all([
        getCategories({
          page,
          limit: LIMIT,
          search: search.trim() || undefined,
          isActive: activeFilter || undefined,
        }),
        getCategories({ page: 1, limit: 100 }),
      ]);
      setCategories(result.categories);
      setUncataloged(result.uncatalogedCourseCategories || []);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
      setAllCategories(full.categories);
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Categories could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [activeFilter, page, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncCategoriesFromCourses();
      toast.success(`Synced ${res.createdCount} category(ies) from existing courses.`);
      await load();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Could not sync categories.");
    } finally {
      setSyncing(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setImage("");
    setIsActive(true);
    setImageFile(null);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setName(category.name);
    setDescription(category.description || "");
    setImage(category.image || "");
    setIsActive(category.isActive);
    setImageFile(null);
    setFormError("");
    setFormOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setFormError("Category name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      let saved: Category;
      if (editing) {
        saved = await updateCategory(editing._id, {
          name: name.trim(),
          description: description.trim(),
          image: image.trim(),
          isActive,
        });
      } else {
        saved = await createCategory({
          name: name.trim(),
          description: description.trim(),
          image: image.trim(),
          isActive,
        });
      }

      if (imageFile) {
        try {
          await uploadCategoryImage(saved._id, imageFile);
        } catch (imgErr) {
          const response = imgErr as { response?: { data?: { message?: string } } };
          toast.info(
            response.response?.data?.message ||
              "Category saved, but image file upload failed (you can provide an image URL instead)."
          );
        }
      }

      toast.success(editing ? "Category updated." : "Category created.");
      setFormOpen(false);
      await load();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setFormError(response.response?.data?.message || "Could not save category.");
    } finally {
      setSaving(false);
    }
  };

  const openCourses = async (categoryId: string) => {
    setViewLoading(true);
    try {
      setViewCategory(await getCategoryWithCourses(categoryId, 1, 20));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Could not load category courses.");
    } finally {
      setViewLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await deleteCategory(
        deleteTarget._id,
        (deleteTarget.courseCount ?? 0) > 0 ? reassignTo : undefined
      );
      toast.success(
        result.reassignedCourses > 0
          ? `Deleted "${deleteTarget.name}" and reassigned ${result.reassignedCourses} course(s).`
          : `Deleted "${deleteTarget.name}".`
      );
      setDeleteTarget(null);
      setReassignTo("");
      await load();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Could not delete category.");
    } finally {
      setDeleting(false);
    }
  };

  const reassignOptions = deleteTarget
    ? allCategories.filter((c) => c._id !== deleteTarget._id)
    : [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <FolderKanban size={15} /> Content Organization
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Course Categories
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, edit, and organize course categories with safe reassignment before deletion.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSync()}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={syncing ? "animate-spin" : ""} /> Sync from courses
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={16} /> New Category
          </button>
        </div>
      </header>

      {uncataloged.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm text-amber-900">
          <p>
            <strong>{uncataloged.length}</strong> category name(s) used by existing courses are not yet cataloged:{" "}
            <span className="font-medium">{uncataloged.map((u) => u.name).slice(0, 4).join(", ")}</span>
          </p>
          <button
            type="button"
            onClick={() => void handleSync()}
            disabled={syncing}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Import all
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="relative md:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search categories"
              placeholder="Search category name or description…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <select
            aria-label="Filter by status"
            value={activeFilter}
            onChange={(event) => {
              setActiveFilter(event.target.value as "" | "true" | "false");
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {error ? (
          <div className="p-6">
            <p role="alert" className="flex items-center gap-2 text-sm text-rose-700">
              <AlertCircle size={17} /> {error}
            </p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : loading && categories.length === 0 ? (
          <AdminTableSkeleton rows={5} cols={5} />
        ) : categories.length === 0 ? (
          <AdminEmptyState
            icon={FolderKanban}
            title="No categories found"
            description="Create a new category or sync categories already referenced by courses."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <Plus size={15} /> Create category
              </button>
            }
          />
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <article
                key={category._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-indigo-200 hover:shadow-sm"
              >
                <div className="relative h-32 bg-slate-100">
                  {category.image ? (
                    <img
                      src={category.image}
                      alt={category.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center bg-gradient-to-br from-indigo-50 to-slate-100 text-indigo-300">
                      <FolderKanban size={36} />
                    </div>
                  )}
                  <div className="absolute right-2.5 top-2.5">
                    <AdminStatusBadge
                      status={category.isActive ? "active" : "inactive"}
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-base font-bold text-slate-900">{category.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                    {category.description || "No description provided."}
                  </p>

                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                    <BookOpen size={14} className="text-indigo-600" />
                    <span>
                      <strong>{category.courseCount ?? 0}</strong> courses
                      {(category.publishedCourseCount ?? 0) > 0 && (
                        <span className="text-emerald-600">
                          {" "}({category.publishedCourseCount} published)
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => void openCourses(category._id)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Courses
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(category)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 size={12} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(category);
                        setReassignTo("");
                      }}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {!error && (
          <AdminPagination
            page={page}
            totalPages={totalPages}
            total={total}
            label="categories"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </section>

      {/* Create / Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setFormOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-xl"
          >
            <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editing ? "Edit Category" : "Create Category"}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={(event) => void handleSave(event)} className="space-y-4 p-6">
              <label className="block text-sm font-medium text-slate-700">
                Category Name
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Data Science"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Description
                <textarea
                  rows={3}
                  maxLength={500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description of courses in this category…"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Image URL
                <input
                  type="url"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://example.com/category.jpg"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Or Upload Image File (optional, max 5 MB)
                <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-dashed border-slate-300 px-3 py-2.5">
                  <Upload size={16} className="text-slate-400" />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-600"
                  />
                </div>
              </label>

              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Category is active and available for courses
              </label>

              {formError && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {formError}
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
                  {editing ? "Save Changes" : "Create Category"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {/* Courses in Category Modal */}
      {viewLoading && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40">
          <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 text-sm text-slate-600 shadow-lg">
            <LoaderCircle size={17} className="animate-spin text-indigo-600" /> Loading courses…
          </div>
        </div>
      )}
      {viewCategory && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setViewCategory(null);
          }}
        >
          <section role="dialog" aria-modal="true" className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-xl flex flex-col">
            <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{viewCategory.category.name}</h2>
                <p className="text-xs text-slate-500">{viewCategory.pagination.total} course(s) in this category</p>
              </div>
              <button
                type="button"
                onClick={() => setViewCategory(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto p-6">
              {viewCategory.courses.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No courses are currently assigned to this category.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {viewCategory.courses.map((course) => (
                    <li key={course._id} className="flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{course.title}</p>
                        <p className="text-xs text-slate-500">
                          {course.instructor?.name || "Instructor"} · {course.difficulty} · {course.duration} min
                        </p>
                      </div>
                      <AdminStatusBadge status={course.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <footer className="border-t border-slate-100 px-6 py-3.5 text-right">
              <button
                type="button"
                onClick={() => setViewCategory(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}

      {/* Delete / Safe Reassign Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) setDeleteTarget(null);
          }}
        >
          <section role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Delete “{deleteTarget.name}”?</h2>
            {(deleteTarget.courseCount ?? 0) > 0 ? (
              <div className="mt-3 space-y-3 text-sm text-slate-600">
                <p>
                  <strong>{deleteTarget.courseCount}</strong> course(s) currently reference this category.
                  To keep data safe, select another category to reassign them before deletion.
                </p>
                {reassignOptions.length === 0 ? (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                    No other categories exist yet. Create another category first before deleting this one.
                  </p>
                ) : (
                  <select
                    value={reassignTo}
                    onChange={(e) => setReassignTo(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800"
                  >
                    <option value="">Select reassignment category…</option>
                    {reassignOptions.map((option) => (
                      <option key={option._id} value={option._id}>
                        {option.name} ({option.courseCount ?? 0} courses)
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-600">
                No courses reference this category. It can be safely deleted.
              </p>
            )}
            <footer className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  deleting ||
                  ((deleteTarget.courseCount ?? 0) > 0 && !reassignTo)
                }
                onClick={() => void confirmDelete()}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting && <LoaderCircle size={15} className="animate-spin" />}
                {(deleteTarget.courseCount ?? 0) > 0 ? "Reassign & Delete" : "Delete"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
