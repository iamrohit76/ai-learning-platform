import { useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  placeholder?: string;
  error?: string;
}

function PasswordInput({ id, label, value, onChange, autoComplete = "new-password", placeholder = "Enter your password", error }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <LockKeyhole size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input id={id} type={visible ? "text" : "password"} value={value} onChange={(event) => onChange(event.target.value)} autoComplete={autoComplete} placeholder={placeholder} minLength={autoComplete === "current-password" ? undefined : 8} maxLength={72} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} required className={`w-full rounded-xl border bg-white py-3 pl-10 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 ${error ? "border-rose-300" : "border-slate-200 hover:border-slate-300"}`} />
        <button type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-indigo-600">{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button>
      </div>
      {error && <p id={`${id}-error`} className="mt-1.5 text-xs text-rose-600">{error}</p>}
    </div>
  );
}

export default PasswordInput;
