import { useState } from "react";
import { AlertTriangle, LoaderCircle, X } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger" | "warning";
  loading?: boolean;
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  minReasonLength?: number;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export default function ConfirmDialog(props: ConfirmDialogProps) {
  if (!props.open) return null;
  return <ConfirmDialogBody {...props} />;
}

function ConfirmDialogBody({
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
  loading = false,
  requireReason = false,
  reasonLabel = "Reason",
  reasonPlaceholder = "Provide a clear reason…",
  minReasonLength = 3,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState("");

  const confirmStyle =
    tone === "danger"
      ? "bg-rose-600 text-white hover:bg-rose-700"
      : tone === "warning"
      ? "bg-amber-600 text-white hover:bg-amber-700"
      : "bg-indigo-600 text-white hover:bg-indigo-700";

  const iconWrap =
    tone === "danger"
      ? "bg-rose-50 text-rose-600"
      : tone === "warning"
      ? "bg-amber-50 text-amber-600"
      : "bg-indigo-50 text-indigo-600";

  const submit = () => {
    if (requireReason && reason.trim().length < minReasonLength) {
      setValidationError(`Please enter at least ${minReasonLength} characters.`);
      return;
    }
    setValidationError("");
    onConfirm(reason.trim());
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md rounded-2xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-5">
          <div className="flex items-start gap-3">
            <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${iconWrap}`}>
              <AlertTriangle size={20} />
            </div>
            <div>
              <h2 id="confirm-dialog-title" className="text-base font-bold text-slate-900">
                {title}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">{description}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {requireReason && (
          <div className="px-6 pt-4">
            <label className="block text-sm font-medium text-slate-700">
              {reasonLabel}
              <textarea
                rows={3}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (validationError) setValidationError("");
                }}
                placeholder={reasonPlaceholder}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"
              />
            </label>
            {validationError && (
              <p role="alert" className="mt-1 text-xs text-rose-600">
                {validationError}
              </p>
            )}
          </div>
        )}

        <footer className="mt-5 flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={submit}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50 ${confirmStyle}`}
          >
            {loading && <LoaderCircle size={15} className="animate-spin" />}
            {confirmLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}
