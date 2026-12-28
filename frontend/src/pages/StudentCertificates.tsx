import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Award, CircleCheck, GraduationCap, Printer, Sparkles, X } from "lucide-react";
import { claimCertificate, getProgressDashboard, type ProgressDashboardCourse } from "../services/progress.service";
import type { CourseCertificate } from "../services/enrollment.service";

function issuedDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

function CertificateView({ item, close }: { item: CourseCertificate; close: () => void }) {
  return createPortal(
    <dialog ref={node => { if (node && !node.open) node.showModal(); }} onCancel={close}
      aria-labelledby="certificate-title" className="m-auto max-h-[95dvh] w-[min(94vw,850px)] rounded-2xl bg-white p-3 shadow-xl backdrop:bg-slate-950/50 print:static print:max-h-none print:w-full print:shadow-none">
      <style>{'@media print { body:has(dialog[open]) > :not(dialog) { display:none!important } dialog::backdrop { background:white } }'}</style>
      <div className="mb-3 flex items-center justify-end gap-3 print:hidden">
        <button onClick={() => window.print()} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"><Printer size={16}/>Print or save PDF</button>
        <button aria-label="Close certificate" onClick={close} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><X size={20}/></button>
      </div>
      <article className="rounded-xl border-4 border-double border-indigo-300 bg-linear-to-br from-indigo-50 via-white to-cyan-50 px-5 py-10 text-center text-slate-900 [overflow-wrap:anywhere] sm:p-14">
        <p className="flex items-center justify-center gap-2 font-bold text-indigo-700"><Sparkles size={20}/>LearnSphere</p>
        <Award className="mx-auto my-6 text-amber-600" size={54}/>
        <h2 id="certificate-title" className="font-serif text-3xl sm:text-5xl">Certificate of Completion</h2>
        <p className="mt-6 text-sm text-slate-600">Presented to</p>
        <h3 className="my-3 text-2xl font-bold text-indigo-800 sm:text-4xl">{item.studentName}</h3>
        <p className="text-sm text-slate-600">for completing all published lessons in</p>
        <p className="mt-2 text-xl font-semibold">{item.courseTitle}</p>
        <p className="mt-9 border-t border-indigo-100 pt-5 text-sm">Issued {issuedDate(item.issuedAt)}</p>
        <p className="mt-2 font-mono text-xs text-slate-600">ID {item.certificateId}</p>
      </article>
    </dialog>, document.body
  );
}

export default function StudentCertificates() {
  const [courses, setCourses] = useState<ProgressDashboardCourse[]>();
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [selected, setSelected] = useState<CourseCertificate>();
  useEffect(() => {
    let active = true;
    getProgressDashboard().then(data => {
      if (active) setCourses(data.courses.filter(row => row.progress.isCompleted || row.enrollment.certificate));
    }).catch(() => { if (active) setError("Could not load your certificates."); });
    return () => { active = false; };
  }, [retry]);

  async function issue(id: string) {
    if (busy) return;
    setBusy(id);
    setError("");
    try {
      const certificate = await claimCertificate(id);
      setCourses(rows => rows?.map(row => row.enrollment.course._id === id
        ? { ...row, enrollment: { ...row.enrollment, certificate } } : row));
      if (certificate.status === "issued") setSelected(certificate);
    } catch {
      setError("Could not issue this certificate. Refresh to check your latest course progress.");
    } finally { setBusy(""); }
  }

  return <div className="mx-auto max-w-6xl space-y-6">
    <header className="rounded-2xl border border-indigo-100 bg-linear-to-br from-indigo-50 via-white to-cyan-50 p-6 sm:p-8">
      <p className="flex items-center gap-2 text-xs font-bold tracking-widest text-indigo-700 uppercase"><GraduationCap size={19}/>Learning records</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">My Certificates</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">Complete every published lesson in a course to claim your certificate. Open an issued certificate to print or save it as a PDF.</p>
    </header>
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error} <button className="font-semibold underline" onClick={() => { setError(""); setCourses(undefined); setRetry(n => n + 1); }}>Refresh</button></p>}
    {!courses && !error && <div role="status" aria-label="Loading certificates" className="h-56 animate-pulse rounded-2xl bg-slate-100"/>}
    {courses?.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <Award size={42} className="mx-auto text-indigo-500"/><h2 className="mt-4 font-bold">No certificates yet</h2>
      <Link to="/student/my-courses" className="mt-4 inline-block text-sm font-semibold text-indigo-700">Continue learning →</Link>
    </div>}
    <div className="grid gap-5 md:grid-cols-2">
      {courses?.map(({enrollment}) => {
        const { course, certificate } = enrollment;
        return <article key={course._id} className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between"><Award size={32} className="text-indigo-600"/>
            <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold capitalize ${certificate?.status === "issued" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>
              {certificate?.status === "issued" && <CircleCheck size={14}/>}{certificate?.status ?? "Eligible"}
            </span>
          </div>
          <h2 className="my-4 text-lg font-bold [overflow-wrap:anywhere]">{certificate?.courseTitle ?? course.title}</h2>
          {certificate && <div className="mb-5 text-sm text-slate-600">Issued {issuedDate(certificate.issuedAt)}
            <p className="mt-1 font-mono text-xs break-all">ID {certificate.certificateId}</p></div>}
          {certificate?.status !== "revoked" && <button disabled={!!busy} onClick={() => certificate ? setSelected(certificate) : void issue(course._id)}
            className="mt-auto rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {certificate ? "View certificate" : busy === course._id ? "Checking progress…" : "Claim certificate"}
          </button>}
        </article>;
      })}
    </div>
    {selected && <CertificateView item={selected} close={() => setSelected(undefined)}/>}
  </div>;
}
