import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type { Course, CourseInput } from "../../services/course.service";

interface CourseEditorProps {
  course: Course | null;
  saving: boolean;
  error: string;
  onClose: () => void;
  onSave: (data: CourseInput, thumbnailFile?: File) => Promise<void>;
}

function linesToList(value: string): string[] {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function CourseEditor({
  course,
  saving,
  error,
  onClose,
  onSave,
}: CourseEditorProps) {
  const [title, setTitle] = useState(course?.title ?? "");
  const [description, setDescription] = useState(course?.description ?? "");
  const [shortDescription, setShortDescription] = useState(
    course?.shortDescription ?? course?.description.slice(0, 300) ?? ""
  );
  const [category, setCategory] = useState(course?.category ?? "");
  const [difficulty, setDifficulty] = useState<CourseInput["difficulty"]>(
    course?.difficulty ?? "beginner"
  );
  const [duration, setDuration] = useState(String(course?.duration ?? 0));
  const [thumbnail, setThumbnail] = useState(course?.thumbnail ?? "");
  const [thumbnailFile, setThumbnailFile] = useState<File>();
  const [objectives, setObjectives] = useState(
    course?.learningObjectives?.join("\n") ?? ""
  );
  const [prerequisites, setPrerequisites] = useState(
    course?.prerequisites?.join("\n") ?? ""
  );
  const [validationError, setValidationError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numericDuration = Number(duration);
    if (!Number.isInteger(numericDuration) || numericDuration < 0) {
      setValidationError("Duration must be a whole number of zero or more minutes.");
      return;
    }
    setValidationError("");
    void onSave(
      {
        title: title.trim(),
        description: description.trim(),
        shortDescription: shortDescription.trim(),
        category: category.trim(),
        difficulty,
        duration: numericDuration,
        thumbnail: thumbnail.trim(),
        learningObjectives: linesToList(objectives),
        prerequisites: linesToList(prerequisites),
      },
      thumbnailFile
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-editor-title"
        className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
          <div>
            <h2 id="course-editor-title" className="text-xl font-bold text-slate-900">
              {course ? "Edit course" : "Create course"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">New courses are saved as drafts.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4 p-5 sm:p-6">
          <label className="block text-sm font-medium text-slate-700">
            Title
            <input
              required
              minLength={3}
              maxLength={150}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-indigo-500"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Short description
            <textarea
              required
              minLength={10}
              maxLength={300}
              rows={2}
              value={shortDescription}
              onChange={(event) => setShortDescription(event.target.value)}
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-indigo-500"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Full description
            <textarea
              required
              minLength={10}
              maxLength={3000}
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-indigo-500"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Category
              <input
                required
                minLength={2}
                maxLength={100}
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-indigo-500"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Difficulty
              <select
                value={difficulty}
                onChange={(event) =>
                  setDifficulty(event.target.value as CourseInput["difficulty"])
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Duration (minutes)
              <input
                type="number"
                required
                min={0}
                step={1}
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-indigo-500"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Thumbnail URL <span className="font-normal text-slate-400">(optional)</span>
              <input
                type="url"
                maxLength={2048}
                value={thumbnail}
                onChange={(event) => setThumbnail(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-indigo-500"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
              Upload thumbnail <span className="font-normal text-slate-400">(optional, max 5 MB)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setThumbnailFile(event.target.files?.[0])}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:font-semibold file:text-indigo-700"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
              Learning objectives <span className="font-normal text-slate-400">(one per line)</span>
              <textarea
                rows={3}
                value={objectives}
                onChange={(event) => setObjectives(event.target.value)}
                className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-indigo-500"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
              Prerequisites <span className="font-normal text-slate-400">(one per line)</span>
              <textarea
                rows={3}
                value={prerequisites}
                onChange={(event) => setPrerequisites(event.target.value)}
                className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-indigo-500"
              />
            </label>
          </div>
          {(validationError || error) && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {validationError || error}
            </p>
          )}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? "Saving…" : course ? "Save changes" : "Create draft"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
