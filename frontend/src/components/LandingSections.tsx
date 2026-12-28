import { Award, Bell, BookOpen, BrainCircuit, ChartColumn, FolderOpen, UsersRound, ArrowUpRight, type LucideIcon } from "lucide-react";

const cards: [LucideIcon, string, string, string][] = [
  [BookOpen, "Course management", "Build modules, sequence lessons and submit courses for review.", "/instructor/courses"],
  [BrainCircuit, "Personalized learning", "Plan study sessions around your goals and deadlines.", "/student/study-planner"],
  [Bell, "Real-time notifications", "Catch announcements and course updates as they arrive.", "/student/notifications"],
  [FolderOpen, "Learning materials", "Organize and publish resources alongside lessons.", "/instructor/materials"],
  [UsersRound, "Instructor management", "Administrators can review teaching accounts and manage access.", "/admin/instructors"],
  [ChartColumn, "Performance analytics", "See how your class is progressing and where learners need support.", "/instructor/performance"],
  [Award, "Course certificates", "Claim, print or save a certificate for each completed course.", "/student/certificates"],
];

export function MoreFeatures({ route }: { route: (path: string) => string }) {
  return <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {cards.map(([Icon, title, description, path], i) =>
      <a key={title} href={route(path)} className={`group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md ${i === 6 ? "sm:col-span-full" : ""}`}>
        <div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700"><Icon size={20}/></span>
          <h3 className="flex-1 font-semibold">{title}</h3><ArrowUpRight size={17} className="text-indigo-600"/></div>
        <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
      </a>)}
  </div>;
}

export function About() {
  return <section id="about" className="mx-auto grid max-w-6xl items-center gap-6 px-5 py-16 lg:grid-cols-2">
    <div className="ls-section-heading !m-0 !text-left">
      <span className="ls-section-kicker">About us</span>
      <h2>About <span>LearnSphere</span></h2>
      <p>We bring lessons, practice and feedback together. Students can ask AI to explain a tricky passage in their own course notes. Instructors can use quiz results to decide what to revisit in class.</p>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <article className="rounded-3xl bg-indigo-50 p-6"><BookOpen className="text-indigo-600"/><h3 className="mt-5 font-bold">Our mission</h3><p className="mt-2 text-sm leading-6 text-slate-700">Give every learner a clear next step, from their first lesson to their final assessment.</p></article>
      <article className="rounded-3xl bg-cyan-50 p-6"><UsersRound className="text-cyan-700"/><h3 className="mt-5 font-bold">Our vision</h3><p className="mt-2 text-sm leading-6 text-slate-700">A classroom where students can learn at their own pace and teachers can see who needs a hand.</p></article>
    </div>
    <div className="rounded-2xl border border-slate-200 p-5 text-center lg:col-span-2">
      <h3 className="font-semibold">Student testimonials</h3>
      <p className="mt-1 text-sm text-slate-600">No student reviews have been published yet.</p>
    </div>
  </section>;
}

export function Contact() {
  return <section id="contact" className="mx-auto grid max-w-6xl gap-6 border-t border-slate-200 px-5 py-12 md:grid-cols-2">
    <div>
      <h2 className="text-2xl font-bold">Contact us</h2>
      <p className="my-3 text-sm leading-6 text-slate-600">For technical issues, use the project’s GitHub page. Keep passwords, account details and private coursework out of public reports.</p>
      <a className="ls-text-link" href="https://github.com/iamrohit76/ai-learning-platform" target="_blank" rel="noopener noreferrer">Visit the project <ArrowUpRight size={16}/></a>
    </div>
    <div className="space-y-3">
      <details id="privacy" className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer font-semibold">Privacy Policy</summary>
        <p className="mt-3 text-sm leading-6 text-slate-600">LearnSphere stores profile information, course enrollments, progress, quiz attempts and AI conversations. Course instructors and administrators can access learning records for their roles. AI requests send prompts and relevant study material to Gemini. Uploaded media uses Cloudinary. Sign out on shared devices to clear stored session credentials.</p>
      </details>
      <details id="terms" className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer font-semibold">Terms and Conditions</summary>
        <p className="mt-3 text-sm leading-6 text-slate-600">Use your own account and access only courses and tools available to your role. Share only materials you have permission to upload. Follow your instructor’s assessment rules and check AI explanations against course materials.</p>
      </details>
    </div>
  </section>;
}
