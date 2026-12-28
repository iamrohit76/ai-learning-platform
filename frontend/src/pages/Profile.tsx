
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { isAxiosError } from "axios";
import {
  AlertCircle, Bell, CalendarDays, Camera, Check, CheckCircle2,
  Eye, EyeOff, GraduationCap, KeyRound, Loader2, LockKeyhole, Mail, Monitor,
  Phone, ShieldCheck, UserRound, X, type LucideIcon,
} from "lucide-react";
import {
  getMyProfile, updateMyProfile, changeMyPassword, uploadProfileAvatar, type UserProfile,
} from "../services/user.service";
import { clearAuthStorage } from "../services/authStorage";
import { disconnectSocket } from "../services/socket.service";
import { useNotifications } from "../hooks/useNotifications";

const tabs = [
  ["Personal Information", UserRound],
  ["Security & Password", LockKeyhole],
  ["Notifications", Bell],
] as const;
const card = "min-w-0 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6";
const input = "w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-10 font-normal text-slate-900 shadow-xs outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100";
const action = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-white shadow-sm transition disabled:opacity-60";
const green = "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800";

function Heading({ icon: Icon, title, detail }: { icon: LucideIcon; title: string; detail: string }) {
  return <div className="mb-5 flex items-center gap-3">
    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${Icon === LockKeyhole ? "bg-amber-100 text-amber-700" : "bg-indigo-50 text-indigo-600"}`}><Icon size={21}/></span>
    <div><h2 className="font-semibold">{title}</h2><p className="mt-0.5 text-[13px] font-normal text-slate-500">{detail}</p></div>
  </div>;
}

function Field({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  return <label className="block min-w-0">{title}
    <span className="relative mt-1.5 block">
      <Icon size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"/>
      {children}
    </span>
  </label>;
}

function PasswordField({ title, name }: { title: string; name: string }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  const current = name === "current";
  return <div className="relative">
    <label htmlFor={name}>{title}</label>
    <input id={name} name={name} required type={visible ? "text" : "password"} maxLength={72}
      autoComplete={current ? "current-password" : "new-password"} minLength={current ? 1 : 8}
      className="mt-1.5 w-full rounded-lg border border-slate-300 py-2.5 pr-11 pl-3 font-normal shadow-xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"/>
    <button type="button" onClick={() => setVisible(!visible)} aria-label={`${visible ? "Hide" : "Show"} ${title}`}
      className="absolute right-1 bottom-0.5 grid size-10 place-items-center rounded-md text-slate-500 hover:text-indigo-600"><Icon size={17}/></button>
  </div>;
}

function Banner({ user, busy, upload }: { user: UserProfile; busy: boolean; upload: (file: File) => void }) {
  const joined = user.createdAt ? new Date(user.createdAt) : null;
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = joined ? Math.max(0, (day(new Date()) - day(joined)) / 86400000) : 0;
  const date = (month: "long" | "short") => joined?.toLocaleDateString("en-US", { month, day: "numeric", year: "numeric" });
  const metrics = [
    [Mail, "Email Address", user.email],
    [ShieldCheck, "Account Status", `${user.accountStatus} • ${user.isEmailVerified ? "Verified" : "Unverified"} Student`],
    [CalendarDays, "Membership", joined ? `Since ${date("short")} (${days} ${days === 1 ? "Day" : "Days"})` : "Date unavailable"],
  ] as const;
  return <section aria-label="Student profile" className="relative isolate overflow-hidden rounded-2xl border border-slate-200 bg-linear-to-r from-[#4F46E5] to-[#3B82F6] p-5 shadow-sm sm:p-6">
    <svg aria-hidden="true" viewBox="0 0 1000 220" preserveAspectRatio="none" className="absolute inset-0 -z-20 size-full">
      <circle cx="984" cy="124" r="113" fill="white" opacity=".11"/>
      <circle cx="740" cy="201" r="129" fill="white" opacity=".07"/>
      {Array.from({ length: 20 }, (_, i) => <path key={i} d={`M ${566+i*9} -24 Q 752 ${170-i*5} 850 ${61-i*5} T 1110 ${98+i*6}`} fill="none" stroke="white" strokeWidth=".8" opacity=".18"/>)}
      {[582,674,797,895,973].map((cx,i) => <circle key={cx} cx={cx} cy={65+i*33%60} r={2+i/3} fill="white" opacity=".3"/>)}
    </svg>
    <div className="absolute inset-0 -z-10 bg-linear-to-b from-transparent from-40% via-white/70 via-65% to-white to-90% sm:from-35% sm:via-70%"/>
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
      <div className="relative shrink-0">
        <div className="grid size-24 place-items-center overflow-hidden rounded-full border-4 border-white bg-indigo-50 text-3xl font-bold text-indigo-700 shadow-lg ring-4 ring-white/35 sm:size-32 xl:size-36">
          {user.profile?.avatar ? <img src={user.profile.avatar} alt={user.name} className="size-full object-cover"/> : user.name.split(/\s+/).slice(0,2).map(s=>s[0]).join("").toUpperCase()}
        </div>
        <label className="absolute right-0 bottom-0 grid size-10 cursor-pointer place-items-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-md hover:text-indigo-600 focus-within:ring-4 focus-within:ring-cyan-300">
          {busy ? <Loader2 size={18} className="animate-spin"/> : <Camera size={18}/>}
          <input type="file" aria-label="Change profile picture" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" disabled={busy}
            onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) upload(file); }}/>
        </label>
      </div>
      <div className="w-full min-w-0 text-center sm:text-left">
        <h2 className="text-2xl font-bold tracking-tight text-white [overflow-wrap:anywhere]">{user.name}</h2>
        <p className="mt-1 text-[13px] text-white [overflow-wrap:anywhere]">{user.email}{joined && " • Joined " + date("long")}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800"><GraduationCap size={15}/>Student Pro</span>
          {user.isEmailVerified && <span className={green}><CheckCircle2 size={14}/>Verified Account</span>}
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {metrics.map(([Icon, label, value]) => <div key={label} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white/85 px-3 py-3 text-left shadow-sm backdrop-blur-lg sm:flex-col sm:items-start sm:gap-1 xl:flex-row xl:items-center xl:gap-3">
            <Icon size={22} className="shrink-0 text-[#4F46E5]"/>
            <div className="min-w-0"><p className="text-xs text-slate-500">{label}</p><p className="mt-0.5 text-[13px] font-semibold first-letter:uppercase [overflow-wrap:anywhere]">{value}</p></div>
          </div>)}
        </div>
      </div>
    </div>
  </section>;
}

function Utilities({ user }: { user: UserProfile }) {
  const agent = navigator.userAgent;
  const browser = agent.includes("Edg/") ? "Edge" : agent.includes("Firefox") ? "Firefox" : agent.includes("Chrome") ? "Chrome" : agent.includes("Safari") ? "Safari" : "Browser";
  const os = agent.match(/Windows|Android|iPhone|iPad|Mac OS|Linux/)?.[0];
  const preview = <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">Preview</span>;
  return <aside className="min-w-0 space-y-5">
    <section className={card}>
      <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Account Security Strength</h2>{preview}</div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <div className="relative grid size-22 place-items-center rounded-full" style={{background:"conic-gradient(#4F46E5 85%, #E2E8F0 0)"}}>
          <div className="grid size-[72px] content-center rounded-full bg-white text-center"><strong className="text-2xl">85%</strong><span className="text-[11px] text-slate-500">Secure</span></div>
        </div>
        <div className="flex flex-col items-start gap-2">
          <span className={green}><Check size={13}/>2FA Enabled</span>
          {user.isEmailVerified ? <span className={green}><Check size={13}/>Verified Email</span> : <span className="text-xs text-amber-800">Email unverified</span>}
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900"><AlertCircle size={13}/>Add Recovery Phone</span>
        </div>
      </div>
    </section>
    <section className={card}>
      <h2 className="font-semibold">Login Activity</h2>
      <p className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600"><Monitor size={16}/>{browser}{os && " on " + os}<span className="text-emerald-700">• Active Now</span></p>
    </section>
  </aside>;
}

function NotificationPanel() {
  const { unreadCount, notifications, markingAll, markAllAsRead, loading, error } = useNotifications();
  return <section className={card}>
    <Heading icon={Bell} title="Notifications" detail={loading ? "Loading…" : `${unreadCount} unread`}/>
    {error && <p role="alert">{error}</p>}
    {!!unreadCount && <button type="button" disabled={markingAll} onClick={() => void markAllAsRead()} className="text-indigo-700">Mark all as read</button>}
    {notifications.map(item => <div className="mt-3 border-t border-slate-100 pt-3" key={item._id}><strong>{item.title}</strong><p className="mt-1 text-slate-600">{item.message}</p></div>)}
    <a className="mt-4 block underline" href="/student/notifications">View all notifications</a>
  </section>;
}

function failure(err: unknown) {
  if (isAxiosError(err)) return err.response?.data?.errors?.[0]?.message || err.response?.data?.message || "Unable to save changes. Please try again.";
  return err instanceof Error ? err.message : "Unable to complete this request.";
}

function syncUser(user: UserProfile) {
  const { id, name, email, role, isEmailVerified } = user;
  const value = JSON.stringify({ id, name, email, role, isEmailVerified, avatar: user.profile?.avatar });
  sessionStorage.setItem("user", value);
  if (localStorage.getItem("rememberMe") === "true") localStorage.setItem("user", value);
  window.dispatchEvent(new Event("auth-change"));
}

export default function Profile() {
  const [user, setUser] = useState<UserProfile>();
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState("");
  const [draft, setDraft] = useState({ name: "", phone: "", studyTrack: "", bio: "" });
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  useEffect(() => {
    let active = true;
    getMyProfile().then(profile => {
      if (!active) return;
      setUser(profile);
      setDraft({ name: profile.name, phone: profile.profile?.phone || "", studyTrack: profile.profile?.studyTrack || "", bio: profile.profile?.bio || "" });
    }).catch(err => { if (active) setNotice({ text: failure(err), error: true }); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!notice || notice.error) return;
    const timer = window.setTimeout(() => setNotice(undefined), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function update(file?: File) {
    if (busy) return;
    setNotice(undefined);
    setBusy(file ? "photo" : "details");
    try {
      if (file && (!["image/jpeg","image/png","image/gif","image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)) {
        throw new Error("Choose a JPEG, PNG, GIF or WebP image up to 5 MB.");
      }
      const saved = file ? await uploadProfileAvatar(file) : await updateMyProfile(draft);
      if (!file) setDraft({ name: saved.name, phone: saved.profile.phone, bio: saved.profile.bio, studyTrack: saved.profile.studyTrack || "" });
      setUser(previous => ({ ...previous, ...saved }));
      syncUser(saved);
      setNotice({ text: file ? "Profile picture updated." : "Changes saved." });
    } catch (err) { setNotice({ text: failure(err), error: true }); }
    finally { setBusy(""); }
  }

  async function change(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const currentPassword = String(values.get("current"));
    const newPassword = String(values.get("new"));
    if (!/(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z0-9\s])/.test(newPassword)) {
      setNotice({ text: "Include uppercase and lowercase letters, a number and a symbol.", error: true });
      return;
    }
    if (values.get("confirm") !== newPassword) {
      setNotice({ text: "The new passwords do not match.", error: true });
      return;
    }
    setBusy("password");
    setNotice(undefined);
    try {
      await changeMyPassword({ currentPassword, newPassword });
      form.reset();
      setNotice({ text: "Password updated. Please sign in again." });
      disconnectSocket();
      clearAuthStorage();
      window.setTimeout(() => window.location.replace("/login"), 1600);
    } catch (err) {
      setNotice({ text: failure(err), error: true });
      setBusy("");
    }
  }

  if (!user) return notice ? <p role="alert" className="text-rose-700">{notice.text}</p> :
    <div role="status" className="grid min-h-80 place-items-center"><Loader2 aria-label="Loading profile" className="animate-spin text-indigo-600"/></div>;

  return <div className="mx-auto max-w-[1500px] space-y-5 text-sm text-slate-900">
    {notice && <div role={notice.error ? "alert" : "status"} className={`fixed top-20 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-xl border bg-white px-4 py-3 shadow-lg ${notice.error ? "border-rose-200 text-rose-800" : "border-emerald-200 text-emerald-800"}`}>
      {notice.error ? <AlertCircle size={18}/> : <CheckCircle2 size={18}/>}
      {notice.text}<button aria-label="Dismiss" onClick={() => setNotice(undefined)}><X size={16}/></button>
    </div>}
    <header>
      <span className="inline-flex rounded-full bg-[#EEF2FF] px-3 py-1 text-[10px] font-bold tracking-wider text-indigo-700">ACCOUNT MANAGEMENT</span>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Profile &amp; Settings</h1>
      <p className="mt-1 text-slate-600">Manage your personal information, account security, and notification preferences.</p>
    </header>
    <Banner user={user} busy={!!busy} upload={file => void update(file)}/>
    <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto border-b border-slate-200 font-medium sm:gap-3">
      {tabs.map(([label, Icon], i) => <button type="button" key={label} aria-pressed={tab === i}
        onClick={() => setTab(i)}
        className={`flex shrink-0 items-center gap-2 border-b-2 px-2.5 py-3 whitespace-nowrap transition-colors ${tab === i ? "border-[#4F46E5] text-[#4F46E5]" : "border-transparent text-slate-600 hover:text-indigo-600"}`}>
        <Icon size={17}/>{label}
      </button>)}
    </nav>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(320px,3fr)]">
      <div className="min-w-0 space-y-5">
        {tab === 0 && <form className={card} onSubmit={e => { e.preventDefault(); void update(); }}>
          <Heading icon={UserRound} title="Personal Information" detail="Update your profile details and bio."/>
          <fieldset disabled={!!busy} className="grid min-w-0 gap-5 font-medium sm:grid-cols-2">
            <Field title="Full Name" icon={UserRound}>
              <input className={input} required minLength={2} maxLength={100} autoComplete="name" value={draft.name} onChange={e => setDraft({...draft, name:e.target.value})}/>
            </Field>
            <Field title="Email Address" icon={Mail}>
              <input className={input + (user.isEmailVerified ? " !pr-22" : "")} type="email" value={user.email} readOnly aria-label="Email Address"/>
              {user.isEmailVerified && <span className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-1 text-xs text-cyan-800"><CheckCircle2 size={14} className="text-[#06B6D4]"/>Verified</span>}
            </Field>
            <Field title="Phone Number" icon={Phone}>
              <input type="tel" autoComplete="tel" className={input} placeholder="+91 9876543210" maxLength={24} value={draft.phone} onChange={e => setDraft({...draft, phone:e.target.value})}/>
            </Field>
            <Field title="Study Track / Major" icon={GraduationCap}>
              <input className={input} maxLength={120} placeholder="Computer Science & Engineering" value={draft.studyTrack} onChange={e => setDraft({...draft, studyTrack:e.target.value})}/>
            </Field>
            <div className="sm:col-span-2">
              <label htmlFor="bio">About Me (Bio)</label>
              <textarea id="bio" rows={3} maxLength={500} className="mt-1.5 block w-full rounded-lg border border-slate-300 p-3 font-normal leading-6 shadow-xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                value={draft.bio} onChange={e => setDraft({...draft, bio:e.target.value})}/>
              <p className="mt-1 text-right text-xs font-normal text-slate-500">{draft.bio.length}/500</p>
            </div>
          </fieldset>
          <div className="mt-4 flex justify-end font-medium"><button disabled={!!busy} className={action + " bg-[#4F46E5] hover:bg-indigo-700"}>{busy === "details" && <Loader2 size={16} className="animate-spin"/>}Save Changes</button></div>
        </form>}
        {tab <= 1 && <form className={card} onSubmit={change}>
          <Heading icon={LockKeyhole} title="Change Password" detail="Keep your account secure with a strong password."/>
          <fieldset className="grid min-w-0 gap-4 font-medium sm:grid-cols-2" disabled={!!busy}>
            <div className="sm:col-span-2"><PasswordField title="Current Password" name="current"/></div>
            <PasswordField title="New Password" name="new"/>
            <PasswordField title="Confirm New Password" name="confirm"/>
          </fieldset>
          <p className="my-5 flex gap-2 rounded-xl border border-amber-100 bg-amber-50 p-3 text-[13px] leading-5 text-amber-900">
            <KeyRound size={17} className="shrink-0"/>Your new password must contain at least 8 characters, including uppercase, lowercase, numbers, and symbols.
          </p>
          <div className="flex justify-end font-medium"><button disabled={!!busy} className={action + " bg-slate-900 hover:bg-indigo-950"}>{busy === "password" && <Loader2 size={16} className="animate-spin"/>}Update Password</button></div>
        </form>}
        {tab === 2 && <NotificationPanel/>}
      </div>
      <Utilities user={user}/>
    </div>
  </div>;
}
