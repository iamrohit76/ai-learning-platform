import type { ReactNode } from "react";
import {
  BookOpen,
  BrainCircuit,
  Check,
  GraduationCap,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";

interface AuthLayoutProps {
  children: ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  header?: ReactNode;
}

const benefits = [
  { icon: Sparkles, label: "Smart learning" },
  { icon: BrainCircuit, label: "AI assistance" },
  { icon: Check, label: "Track your progress" },
];

function AuthLayout({ children, eyebrow, title, description, header }: AuthLayoutProps) {
  return (
    <main className="min-h-screen bg-white text-slate-900 lg:grid lg:grid-cols-2">
      <section className="relative hidden min-h-screen overflow-hidden border-r border-slate-200 bg-slate-50 px-10 py-9 lg:flex lg:flex-col xl:px-16">
        <div className="pointer-events-none absolute -left-24 top-24 h-80 w-80 rounded-full bg-indigo-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-48 h-80 w-80 rounded-full bg-cyan-200/40 blur-3xl" />
        <Link to="/" className="relative z-10 inline-flex w-fit items-center gap-2.5 text-lg font-bold tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-200">
            <Sparkles size={19} />
          </span>
          <span>Learn<span className="text-indigo-600">Sphere</span></span>
        </Link>

        <div className="relative z-10 m-auto w-full max-w-xl py-12">
          <h2 className="text-4xl font-bold leading-[1.12] tracking-tight xl:text-5xl">
            Start your journey<br />
            with <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">smarter learning.</span>
          </h2>
          <p className="mt-5 max-w-lg text-sm leading-7 text-slate-600 xl:text-base">
            Join thousands of learners and educators using adaptive AI tools, verified course assessments, and real-time study assistance.
          </p>

          <div className="relative mt-10 min-h-[270px] max-w-xl">
            <div className="absolute left-0 top-0 w-[68%] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-200/70">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-50 text-indigo-600"><BrainCircuit size={17} /></span>
                <div><p className="text-xs font-semibold">AI Study Assistant</p><p className="text-[10px] text-slate-400">Here to help you learn</p></div>
                <span className="ml-auto rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-medium text-emerald-700">Online</span>
              </div>
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[11px] leading-5 text-slate-600">Can you explain neural networks simply?</div>
              <div className="mt-2 flex gap-2 rounded-xl bg-indigo-50/70 p-3 text-[11px] leading-5 text-slate-700">
                <Sparkles className="mt-0.5 shrink-0 text-indigo-600" size={13} />
                <span>Think of them like connected layers that learn patterns...</span>
              </div>
              <div className="mt-3 flex gap-2"><span className="rounded-full border border-slate-200 px-2 py-1 text-[9px] text-slate-500">Clear answers</span><span className="rounded-full border border-slate-200 px-2 py-1 text-[9px] text-slate-500">Ask a follow-up</span></div>
            </div>

            <div className="absolute right-0 top-36 w-[61%] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-200/70">
              <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-cyan-50 text-cyan-700"><BookOpen size={16} /></span><div><p className="text-xs font-semibold">Course Progress</p><p className="mt-0.5 text-[10px] text-slate-500">Advanced Machine Learning · Module 4 of 6</p></div></div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-[78%] rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500" /></div>
              <p className="mt-2 text-[10px] text-slate-500">28 of 36 lessons completed <span className="font-semibold text-indigo-600">· Resume Learning</span></p>
            </div>

            <div className="absolute right-[3%] top-4 hidden flex-col gap-2.5 xl:flex">
              {benefits.slice(0, 2).map(({ icon: Icon, label }) => <div key={label} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] font-semibold text-slate-700 shadow-lg shadow-slate-200/60"><Icon size={14} className="text-indigo-600" />{label}</div>)}
            </div>
            <div className="absolute bottom-0 left-6 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] font-semibold text-slate-700 shadow-lg shadow-slate-200/60"><MessageCircle size={14} className="mr-2 inline text-cyan-600" />Learn at your own pace</div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            {benefits.map(({ icon: Icon, label }) => <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-[11px] font-medium text-slate-600"><Icon size={13} className="text-indigo-600" />{label}</span>)}
          </div>
        </div>
        <p className="relative z-10 flex items-center gap-2 text-xs text-slate-500"><GraduationCap size={15} />Learn at your own pace. Go beyond what you thought possible.</p>
      </section>

      <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-white px-4 py-8 sm:px-8">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-cyan-100/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-28 h-96 w-96 rounded-full bg-indigo-100/50 blur-3xl" />
        <div className="relative z-10 w-full max-w-md">
          <Link to="/" className="mb-6 inline-flex items-center gap-2 text-base font-bold tracking-tight lg:hidden">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-600 to-cyan-500 text-white"><Sparkles size={16} /></span>
            <span>Learn<span className="text-indigo-600">Sphere</span></span>
          </Link>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/70 sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">{eyebrow}</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-1.5 text-sm text-slate-500">{description}</p>
            {header && <div className="mt-5">{header}</div>}
            <div className={header ? "mt-5" : "mt-6"}>{children}</div>
          </div>
          <footer className="mt-5 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
          © {new Date().getFullYear()} LearnSphere Inc. All rights reserved.
          </footer>
        </div>
      </section>
    </main>
  );
}

export default AuthLayout;
