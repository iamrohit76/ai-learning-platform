import { Check, Circle } from "lucide-react";

import { passwordRules as rules } from "../../services/passwordRules";

function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const strength = rules.filter((rule) => rule.test(password)).length;
  const labels = ["", "Getting started", "Fair", "Good", "Strong"];
  return (
    <div className="mt-3" aria-live="polite">
      <div className="mb-2 flex items-center justify-between"><span className="text-xs font-medium text-slate-500">Password strength</span><span className={`text-xs font-semibold ${strength === 4 ? "text-emerald-600" : "text-slate-500"}`}>{labels[strength]}</span></div>
      <div className="flex gap-1.5" aria-hidden="true">{rules.map((rule, index) => <span key={rule.label} className={`h-1 flex-1 rounded-full transition-colors ${index < strength ? (strength === 4 ? "bg-emerald-500" : "bg-indigo-500") : "bg-slate-100"}`} />)}</div>
      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">{rules.map((rule) => { const met = rule.test(password); return <li key={rule.label} className={`flex items-center gap-1.5 text-[11px] ${met ? "text-emerald-700" : "text-slate-400"}`}>{met ? <Check size={13} /> : <Circle size={11} />}<span>{rule.label}</span></li>; })}</ul>
    </div>
  );
}

export default PasswordStrength;
