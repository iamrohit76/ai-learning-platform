import { useEffect } from "react";
import { Bell, CheckCircle2, Info, Megaphone, X } from "lucide-react";
import { useNotifications } from "../hooks/useNotifications";

export default function NotificationToast() {
  const { realtimeNotification, dismissRealtimeNotification } = useNotifications();
  useEffect(() => {
    if (!realtimeNotification) return;
    const timer = window.setTimeout(dismissRealtimeNotification, 6000);
    return () => window.clearTimeout(timer);
  }, [realtimeNotification, dismissRealtimeNotification]);
  if (!realtimeNotification) return null;

  const Icon = realtimeNotification.type === "announcement" ? Megaphone : realtimeNotification.type === "system" ? Info : realtimeNotification.type === "course" ? CheckCircle2 : Bell;
  return <aside role="status" aria-live="polite" className="fixed bottom-4 right-4 z-[80] flex w-[min(24rem,calc(100vw-2rem))] gap-3 rounded-2xl border border-indigo-100 bg-white p-4 shadow-2xl">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Icon size={19}/></span>
    <div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">New notification</p><p className="mt-1 truncate text-sm font-bold text-slate-900">{realtimeNotification.title}</p><p className="mt-1 line-clamp-2 text-sm leading-5 text-slate-600">{realtimeNotification.message}</p></div>
    <button type="button" aria-label="Dismiss notification" onClick={dismissRealtimeNotification} className="-mr-1 -mt-1 h-fit rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={16}/></button>
  </aside>;
}
